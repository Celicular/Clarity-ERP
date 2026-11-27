import { NextResponse } from "next/server";
import { query, queryNotify } from "@/lib/db";
import permissionsCatalog from "@/lib/permissions";

const {
  PERMISSIONS,
  PERMISSION_MAP,
  VIEW_PERMISSION_MAP,
  DEPT_DEFAULT_GRANTS,
  STARTER_ROLE_TEMPLATES,
} = permissionsCatalog;

const SCOPE_RANK = {
  own: 1,
  assigned: 2,
  department: 3,
  all: 4,
};

const globalForAbac = globalThis;
if (!globalForAbac.clarityAbacState) {
  globalForAbac.clarityAbacState = {
    bootstrapped: false,
    userEvalCache: new Map(),
    policyCache: { ts: 0, list: [] },
  };
}

export async function ensureAbacBootstrapped() {
  if (globalForAbac.clarityAbacState.bootstrapped) return;
  try {
    const { rows } = await query(`SELECT COUNT(*)::int AS cnt FROM permissions`);
    if (rows[0]?.cnt > 0) {
      globalForAbac.clarityAbacState.bootstrapped = true;
      return;
    }
  } catch {
    return;
  }

  for (const p of PERMISSIONS) {
    await query(
      `INSERT INTO permissions (key, module, resource, action, scope_capable, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (key) DO UPDATE SET
         module = EXCLUDED.module,
         resource = EXCLUDED.resource,
         action = EXCLUDED.action,
         scope_capable = EXCLUDED.scope_capable,
         description = EXCLUDED.description`,
      [p.key, p.module, p.resource, p.action, p.scopeCapable, p.description]
    );
  }
  globalForAbac.clarityAbacState.bootstrapped = true;
}

export function invalidateAbacCache(userIds = null) {
  const state = globalForAbac.clarityAbacState;
  state.policyCache = { ts: 0, list: [] };
  if (!userIds) {
    state.userEvalCache.clear();
    return;
  }
  for (const uid of userIds) {
    for (const cacheKey of state.userEvalCache.keys()) {
      if (cacheKey.startsWith(`${uid}:`)) {
        state.userEvalCache.delete(cacheKey);
      }
    }
  }
}

export async function bumpUsersPermVersion(runner, userIds = []) {
  const uniqueIds = [...new Set((userIds || []).filter(Boolean))];
  if (uniqueIds.length === 0) {
    await runner(`UPDATE users SET perm_version = perm_version + 1`);
    invalidateAbacCache(null);
    await queryNotify("permissions", "update", null, null, null).catch(() => {});
    return;
  }

  await runner(
    `UPDATE users SET perm_version = perm_version + 1 WHERE id = ANY($1::text[])`,
    [uniqueIds]
  );
  invalidateAbacCache(uniqueIds);
  await queryNotify("permissions", "update", null, uniqueIds, null).catch(() => {});
}

function getByPath(obj, dotPath) {
  if (!obj || !dotPath) return undefined;
  const parts = String(dotPath).split(".");
  let cur = obj;
  for (const part of parts) {
    if (cur === null || cur === undefined) return undefined;
    cur = cur[part];
  }
  return cur;
}

function compareRule(rule, ctx) {
  if (!rule || typeof rule !== "object") return true;
  if (Array.isArray(rule.all)) {
    return rule.all.every((sub) => compareRule(sub, ctx));
  }
  if (Array.isArray(rule.any)) {
    return rule.any.some((sub) => compareRule(sub, ctx));
  }
  if (rule.not) {
    return !compareRule(rule.not, ctx);
  }

  const left = getByPath(ctx, rule.field);
  const right = rule.ref ? getByPath(ctx, rule.ref) : rule.value;

  switch (rule.op) {
    case "eq":
      return left === right;
    case "neq":
      return left !== right;
    case "in":
      return Array.isArray(right) && right.includes(left);
    case "not_in":
      return Array.isArray(right) && !right.includes(left);
    case "lt":
      return Number(left) < Number(right);
    case "lte":
      return Number(left) <= Number(right);
    case "gt":
      return Number(left) > Number(right);
    case "gte":
      return Number(left) >= Number(right);
    case "contains":
      return Array.isArray(left)
        ? left.includes(right)
        : typeof left === "string" && left.includes(String(right ?? ""));
    case "intersects":
      return (
        Array.isArray(left) &&
        Array.isArray(right) &&
        left.some((item) => right.includes(item))
      );
    case "exists":
      return Boolean(left !== undefined && left !== null && left !== "");
    default:
      return false;
  }
}

export function matchesCondition(condition, ctx) {
  if (!condition || typeof condition !== "object") return true;
  const keys = Object.keys(condition);
  if (keys.length === 0) return true;
  try {
    return compareRule(condition, ctx);
  } catch {
    return false;
  }
}

function matchesTargetScope(scope, session, target) {
  if (!target) return true;
  if (scope === "all") return true;

  const ownerId = target.owner_id ?? target.created_by ?? target.user_id ?? target.reported_by ?? null;
  const assignedId = target.assigned_to ?? target.assigned_dev ?? null;
  const targetDept = target.department ?? null;
  const subjectDept = session.sub_role_dept || session.department || null;

  if (scope === "own") {
    return ownerId === session.id;
  }
  if (scope === "assigned") {
    return (
      ownerId === session.id ||
      assignedId === session.id ||
      (Array.isArray(target.attendee_ids) && target.attendee_ids.includes(session.id))
    );
  }
  if (scope === "department") {
    if (ownerId === session.id || assignedId === session.id) return true;
    return Boolean(subjectDept && targetDept && subjectDept === targetDept);
  }
  return false;
}

async function loadAbacPolicies() {
  const state = globalForAbac.clarityAbacState;
  if (Date.now() - state.policyCache.ts < 5000 && state.policyCache.list.length >= 0) {
    if (state.policyCache.ts > 0) return state.policyCache.list;
  }
  try {
    const { rows } = await query(
      `SELECT id, name, priority, effect, resource, action, subject_match, resource_match, env_match
       FROM abac_policies
       WHERE enabled = TRUE
       ORDER BY priority ASC, created_at ASC`
    );
    state.policyCache = { ts: Date.now(), list: rows };
    return rows;
  } catch {
    return [];
  }
}

async function loadUserAuthMaterial(session) {
  const permVersion = session.perm_version || 1;
  const cacheKey = `${session.id}:${permVersion}:${session.role}:${session.role_template_id || ""}:${session.sub_role_dept || ""}`;
  const cache = globalForAbac.clarityAbacState.userEvalCache;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  let overrides = [];
  let templateInfo = null;
  let templatePerms = [];
  let defaultGrants = [];

  try {
    const ovRes = await query(
      `SELECT permission_key, effect, scope, condition, reason, expires_at
       FROM user_permission_overrides
       WHERE user_id = $1 AND (expires_at IS NULL OR expires_at > NOW())`,
      [session.id]
    );
    overrides = ovRes.rows;
  } catch {}

  if (session.role_template_id) {
    try {
      const tplRes = await query(
        `SELECT id, name, department, base_role FROM role_templates WHERE id = $1 LIMIT 1`,
        [session.role_template_id]
      );
      templateInfo = tplRes.rows[0] || null;
      const tpRes = await query(
        `SELECT permission_key, effect, scope, condition
         FROM role_template_permissions
         WHERE template_id = $1`,
        [session.role_template_id]
      );
      templatePerms = tpRes.rows;
    } catch {}
  }

  try {
    const dept = session.sub_role_dept || "";
    const defRes = await query(
      `SELECT permission_key, scope, condition
       FROM role_permission_defaults
       WHERE role = $1 AND department IN ($2, '')`,
      [session.role, dept]
    );
    defaultGrants = defRes.rows;
  } catch {
    defaultGrants = [];
  }

  if (defaultGrants.length === 0 && session.role === "EMPLOYEE") {
    const dept = session.sub_role_dept || "";
    const fallback = DEPT_DEFAULT_GRANTS[dept] || DEPT_DEFAULT_GRANTS[""];
    defaultGrants = fallback.map((g) => ({
      permission_key: g.key,
      scope: g.scope || "all",
      condition: {},
    }));
  }

  const material = { overrides, templateInfo, templatePerms, defaultGrants };
  if (cache.size > 1000) cache.clear();
  cache.set(cacheKey, material);
  return material;
}

function buildContext(session, target, env) {
  return {
    subject: {
      id: session.id,
      email: session.email,
      role: session.role,
      department: session.sub_role_dept || session.department || "",
      sub_role_name: session.sub_role_name || "",
      role_template_id: session.role_template_id || "",
      attributes: session.abac_attributes || {},
    },
    resource: target || {},
    env: env || {},
  };
}

function policyAppliesToKey(policy, permKey) {
  const perm = PERMISSION_MAP[permKey];
  const resource = perm?.resource || permKey.split(":")[0];
  const action = perm?.action || permKey.split(":")[1] || "*";
  const resMatch = policy.resource === "*" || policy.resource === resource;
  const actMatch = policy.action === "*" || policy.action === action;
  return resMatch && actMatch;
}

function mergeBroadestDefault(grants, permKey) {
  const matching = grants.filter((g) => g.permission_key === permKey);
  if (matching.length === 0) return null;
  let best = matching[0];
  for (const g of matching) {
    if ((SCOPE_RANK[g.scope] || 0) > (SCOPE_RANK[best.scope] || 0)) {
      best = g;
    }
  }
  return best;
}

export async function evaluatePermission({ session, permissionKey, target = null, env = {} }) {
  if (!session?.id) {
    return { allowed: false, scope: null, source: "session", reason: "Not authenticated." };
  }

  await ensureAbacBootstrapped();
  const [material, policies] = await Promise.all([
    loadUserAuthMaterial(session),
    loadAbacPolicies(),
  ]);
  const ctx = buildContext(session, target, env);

  const userOverride = material.overrides.find((o) => o.permission_key === permissionKey);

  if (userOverride && userOverride.effect === "DENY") {
    if (matchesCondition(userOverride.condition, ctx)) {
      return {
        allowed: false,
        scope: null,
        source: "user_override_deny",
        reason: userOverride.reason || "Explicitly denied for this user.",
        expiresAt: userOverride.expires_at || null,
      };
    }
  }

  for (const pol of policies) {
    if (pol.effect !== "DENY") continue;
    if (!policyAppliesToKey(pol, permissionKey)) continue;
    if (
      matchesCondition(pol.subject_match, ctx) &&
      (!target || matchesCondition(pol.resource_match, ctx)) &&
      matchesCondition(pol.env_match, ctx)
    ) {
      return {
        allowed: false,
        scope: null,
        source: "abac_policy_deny",
        reason: `Denied by policy: ${pol.name}`,
        policyId: pol.id,
      };
    }
  }

  if (session.role === "ADMIN") {
    return {
      allowed: true,
      scope: "all",
      source: "admin_role",
      reason: "Administrator role grants full access.",
    };
  }

  if (userOverride && userOverride.effect === "ALLOW") {
    if (matchesCondition(userOverride.condition, ctx) && matchesTargetScope(userOverride.scope, session, target)) {
      return {
        allowed: true,
        scope: userOverride.scope || "all",
        source: "user_override_allow",
        reason: userOverride.reason || "Explicitly allowed for this user.",
        expiresAt: userOverride.expires_at || null,
      };
    }
  }

  const tplGrant = material.templatePerms.find((t) => t.permission_key === permissionKey);
  if (tplGrant) {
    if (tplGrant.effect === "DENY" && matchesCondition(tplGrant.condition, ctx)) {
      return {
        allowed: false,
        scope: null,
        source: "role_template_deny",
        reason: `Denied by role template: ${material.templateInfo?.name || session.role_template_id}`,
      };
    }
    if (
      tplGrant.effect === "ALLOW" &&
      matchesCondition(tplGrant.condition, ctx) &&
      matchesTargetScope(tplGrant.scope, session, target)
    ) {
      return {
        allowed: true,
        scope: tplGrant.scope || "all",
        source: "role_template_allow",
        reason: `Granted by role template: ${material.templateInfo?.name || session.role_template_id}`,
      };
    }
  }

  for (const pol of policies) {
    if (pol.effect !== "ALLOW") continue;
    if (!policyAppliesToKey(pol, permissionKey)) continue;
    if (
      matchesCondition(pol.subject_match, ctx) &&
      (!target || matchesCondition(pol.resource_match, ctx)) &&
      matchesCondition(pol.env_match, ctx)
    ) {
      return {
        allowed: true,
        scope: "all",
        source: "abac_policy_allow",
        reason: `Granted by policy: ${pol.name}`,
        policyId: pol.id,
      };
    }
  }

  const rbacGrant = mergeBroadestDefault(material.defaultGrants, permissionKey);
  if (rbacGrant && matchesCondition(rbacGrant.condition, ctx) && matchesTargetScope(rbacGrant.scope, session, target)) {
    return {
      allowed: true,
      scope: rbacGrant.scope || "all",
      source: "rbac_default",
      reason: `Inherited from ${session.role}${session.sub_role_dept ? ` (${session.sub_role_dept})` : ""}`,
    };
  }

  return {
    allowed: false,
    scope: null,
    source: "default_deny",
    reason: `Missing permission: ${permissionKey}`,
  };
}

export async function authorize(session, permissionKey, options = {}) {
  if (!session?.id) {
    return {
      allowed: false,
      scope: null,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const decision = await evaluatePermission({
    session,
    permissionKey,
    target: options.target || null,
    env: options.env || {},
  });

  if (!decision.allowed) {
    return {
      ...decision,
      response: NextResponse.json(
        { error: "Forbidden", reason: decision.reason, permission: permissionKey },
        { status: 403 }
      ),
    };
  }

  return { ...decision, response: null };
}

export function buildSqlScopeFilter(decision, columnMap, params, session) {
  const scope = decision?.scope || "own";
  if (scope === "all") return "1=1";

  const ownerCol = columnMap.owner || "created_by";
  const assignedCol = columnMap.assigned || ownerCol;
  const deptCol = columnMap.department || null;

  if (scope === "own") {
    params.push(session.id);
    return `${ownerCol} = $${params.length}`;
  }

  if (scope === "assigned") {
    params.push(session.id);
    const pIdx = params.length;
    if (assignedCol === ownerCol) return `${ownerCol} = $${pIdx}`;
    return `(${ownerCol} = $${pIdx} OR ${assignedCol} = $${pIdx})`;
  }

  if (scope === "department") {
    const dept = session.sub_role_dept || session.department || "";
    params.push(session.id);
    const uIdx = params.length;
    if (!deptCol || !dept) return `(${ownerCol} = $${uIdx} OR ${assignedCol} = $${uIdx})`;
    params.push(dept);
    const dIdx = params.length;
    return `(${ownerCol} = $${uIdx} OR ${assignedCol} = $${uIdx} OR ${deptCol} = $${dIdx})`;
  }

  params.push(session.id);
  return `${ownerCol} = $${params.length}`;
}

export async function getUserCapabilities(session) {
  await ensureAbacBootstrapped();
  const material = await loadUserAuthMaterial(session);
  const permissions = {};

  for (const p of PERMISSIONS) {
    const dec = await evaluatePermission({ session, permissionKey: p.key });
    permissions[p.key] = {
      allowed: dec.allowed,
      scope: dec.scope,
      source: dec.source,
      reason: dec.reason,
      expiresAt: dec.expiresAt || null,
    };
  }

  const visibleViews = Object.entries(VIEW_PERMISSION_MAP)
    .filter(([, permKey]) => Boolean(permissions[permKey]?.allowed))
    .map(([viewId]) => viewId);

  return {
    permissions,
    visibleViews,
    roleTemplate: material.templateInfo,
    attributes: session.abac_attributes || {},
    overrides: material.overrides,
  };
}

export { PERMISSIONS, PERMISSION_MAP, VIEW_PERMISSION_MAP, STARTER_ROLE_TEMPLATES };

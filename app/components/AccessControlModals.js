"use client";

import { useState, useEffect, useCallback } from "react";

const EXPIRY_PRESETS = [
  { label: "Permanent", value: "" },
  { label: "24 Hours", value: "24h" },
  { label: "7 Days", value: "7d" },
  { label: "30 Days", value: "30d" },
];

function computeExpiryIso(preset) {
  if (!preset) return null;
  const now = Date.now();
  if (preset === "24h") return new Date(now + 24 * 3600 * 1000).toISOString();
  if (preset === "7d") return new Date(now + 7 * 24 * 3600 * 1000).toISOString();
  if (preset === "30d") return new Date(now + 30 * 24 * 3600 * 1000).toISOString();
  return null;
}

function groupCatalog(catalog) {
  const groups = {};
  for (const item of catalog || []) {
    if (!groups[item.module]) groups[item.module] = [];
    groups[item.module].push(item);
  }
  return Object.entries(groups);
}

export function RoleTemplatesModal({ isOpen, onClose, users, onChanged }) {
  const [tab, setTab] = useState("templates");
  const [templates, setTemplates] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingTplId, setEditingTplId] = useState(null);
  const [tplName, setTplName] = useState("");
  const [tplDesc, setTplDesc] = useState("");
  const [tplDept, setTplDept] = useState("Development");
  const [tplGrants, setTplGrants] = useState({});
  const [bulkUserIds, setBulkUserIds] = useState([]);

  const [polName, setPolName] = useState("");
  const [polEffect, setPolEffect] = useState("DENY");
  const [polResource, setPolResource] = useState("*");
  const [polAction, setPolAction] = useState("*");
  const [polPriority, setPolPriority] = useState(100);
  const [polSubjectDept, setPolSubjectDept] = useState("");
  const [polMaxAmount, setPolMaxAmount] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [tRes, cRes, pRes] = await Promise.all([
        fetch("/api/role-templates").then((r) => r.json()),
        fetch("/api/auth/capabilities").then((r) => r.json()),
        fetch("/api/abac-policies").then((r) => r.json()),
      ]);
      setTemplates(tRes.templates || []);
      setCatalog(cRes.catalog || []);
      setPolicies(pRes.policies || []);
    } catch {
      setError("Failed to load templates and policies.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) loadData();
  }, [isOpen, loadData]);

  if (!isOpen) return null;

  function startNewTemplate() {
    setEditingTplId("new");
    setTplName("");
    setTplDesc("");
    setTplDept("Development");
    setTplGrants({});
    setBulkUserIds([]);
    setError("");
    setSuccess("");
  }

  function startEditTemplate(tpl) {
    setEditingTplId(tpl.id);
    setTplName(tpl.name);
    setTplDesc(tpl.description || "");
    setTplDept(tpl.department || "");
    const map = {};
    for (const g of tpl.grants || []) {
      map[g.permission_key] = { effect: g.effect || "ALLOW", scope: g.scope || "all" };
    }
    setTplGrants(map);
    const assignedIds = (users || [])
      .filter((u) => u.role_template_id === tpl.id)
      .map((u) => u.id);
    setBulkUserIds(assignedIds);
    setError("");
    setSuccess("");
  }

  function toggleTplGrant(key, nextEffect) {
    setTplGrants((prev) => {
      const next = { ...prev };
      if (!nextEffect) {
        delete next[key];
      } else {
        next[key] = { effect: nextEffect, scope: prev[key]?.scope || "all" };
      }
      return next;
    });
  }

  function setTplScope(key, scope) {
    setTplGrants((prev) => ({
      ...prev,
      [key]: { effect: prev[key]?.effect || "ALLOW", scope },
    }));
  }

  async function saveTemplate() {
    if (!tplName.trim()) {
      setError("Template name is required (e.g. Engineer).");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const grants = Object.entries(tplGrants).map(([permission_key, cfg]) => ({
        permission_key,
        effect: cfg.effect,
        scope: cfg.scope,
      }));
      const isNew = editingTplId === "new";
      const url = isNew ? "/api/role-templates" : `/api/role-templates/${editingTplId}`;
      const method = isNew ? "POST" : "PUT";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: tplName.trim(),
          description: tplDesc.trim(),
          base_role: "EMPLOYEE",
          department: tplDept,
          grants,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save template");

      const savedId = isNew ? data.id : editingTplId;
      if (bulkUserIds.length > 0) {
        await fetch(`/api/role-templates/${savedId}/assign`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userIds: bulkUserIds, syncDepartment: Boolean(tplDept) }),
        });
      }

      setSuccess(`Saved role template "${tplName.trim()}".`);
      setEditingTplId(null);
      await loadData();
      onChanged?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteTemplate(tpl) {
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/role-templates/${tpl.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete template");
      setSuccess(`Deleted template "${tpl.name}".`);
      if (editingTplId === tpl.id) setEditingTplId(null);
      await loadData();
      onChanged?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function createPolicy() {
    if (!polName.trim()) {
      setError("Policy name is required.");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const subjectMatch = polSubjectDept
        ? { field: "subject.department", op: "eq", value: polSubjectDept }
        : {};
      const resourceMatch = polMaxAmount
        ? { field: "resource.deal_value", op: "lte", value: Number(polMaxAmount) }
        : {};

      const res = await fetch("/api/abac-policies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: polName.trim(),
          effect: polEffect,
          resource: polResource,
          action: polAction,
          priority: Number(polPriority) || 100,
          subject_match: subjectMatch,
          resource_match: resourceMatch,
          enabled: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create policy");

      setPolName("");
      setPolSubjectDept("");
      setPolMaxAmount("");
      setSuccess("ABAC policy added.");
      await loadData();
      onChanged?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function togglePolicy(pol) {
    try {
      await fetch("/api/abac-policies", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pol.id, enabled: !pol.enabled }),
      });
      await loadData();
      onChanged?.();
    } catch {}
  }

  async function deletePolicy(id) {
    try {
      await fetch(`/api/abac-policies?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      await loadData();
      onChanged?.();
    } catch {}
  }

  const grouped = groupCatalog(catalog);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[90vh] bg-[#141414] border border-[#262626] rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#242424] shrink-0">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-orange-400 text-xl">verified_user</span>
            <div>
              <h3 className="text-base font-bold text-white">Role Templates &amp; ABAC Engine</h3>
              <p className="text-xs text-zinc-400">
                Create reusable templates like Engineer, bulk-assign teams, and define conditional ABAC policies.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white cursor-pointer">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="flex items-center justify-between px-6 pt-3 pb-0 border-b border-[#242424] shrink-0">
          <div className="flex gap-2">
            {[
              { id: "templates", label: `Role Templates (${templates.length})` },
              { id: "policies", label: `ABAC Policies (${policies.length})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => { setTab(t.id); setError(""); setSuccess(""); }}
                className={`px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors cursor-pointer ${
                  tab === t.id
                    ? "border-orange-500 text-white bg-[#1a1a1a]"
                    : "border-transparent text-zinc-500 hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "templates" && !editingTplId && (
            <button
              onClick={startNewTemplate}
              className="mb-2 px-3.5 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">add</span>
              New Template
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-medium">
              {error}
            </div>
          )}
          {success && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
              {success}
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-sm text-zinc-500">Loading access configuration...</div>
          ) : tab === "templates" && editingTplId ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white">
                  {editingTplId === "new" ? "Create Role Template" : `Edit Template: ${tplName}`}
                </h4>
                <button
                  onClick={() => setEditingTplId(null)}
                  className="text-xs text-zinc-400 hover:text-white cursor-pointer"
                >
                  Back to templates list
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-zinc-400">Template Name</label>
                  <input
                    value={tplName}
                    onChange={(e) => setTplName(e.target.value)}
                    placeholder="e.g. Engineer"
                    className="h-10 px-3 rounded-lg bg-[#1a1a1a] border border-[#2a2a2a] text-sm text-white"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-zinc-400">Default Department</label>
                  <select
                    value={tplDept}
                    onChange={(e) => setTplDept(e.target.value)}
                    className="h-10 px-3 rounded-lg bg-[#1a1a1a] border border-[#2a2a2a] text-sm text-white"
                  >
                    <option value="">General / Cross-Department</option>
                    <option value="Development">Development</option>
                    <option value="Sales">Sales</option>
                    <option value="Finance">Finance</option>
                    <option value="HR">HR</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-zinc-400">Description</label>
                  <input
                    value={tplDesc}
                    onChange={(e) => setTplDesc(e.target.value)}
                    placeholder="Capabilities included in this role"
                    className="h-10 px-3 rounded-lg bg-[#1a1a1a] border border-[#2a2a2a] text-sm text-white"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[#111111] border border-[#242424] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-white">Assign Users to This Role Template</div>
                    <div className="text-[11px] text-zinc-500">
                      Checked users receive all capabilities below upon save.
                    </div>
                  </div>
                  <span className="text-xs text-orange-400 font-semibold">{bulkUserIds.length} selected</span>
                </div>
                <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {(users || []).filter((u) => u.role !== "ADMIN").map((u) => {
                    const checked = bulkUserIds.includes(u.id);
                    return (
                      <label
                        key={u.id}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                          checked
                            ? "bg-orange-500/10 border-orange-500/40 text-white"
                            : "bg-[#181818] border-[#262626] text-zinc-400"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) setBulkUserIds((p) => [...p, u.id]);
                            else setBulkUserIds((p) => p.filter((x) => x !== u.id));
                          }}
                          className="accent-orange-500"
                        />
                        <span className="truncate">{u.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4">
                {grouped.map(([modName, perms]) => (
                  <div key={modName} className="rounded-xl bg-[#181818] border border-[#252525] overflow-hidden">
                    <div className="px-4 py-2.5 bg-[#1d1d1d] border-b border-[#262626] text-xs font-bold text-white">
                      {modName}
                    </div>
                    <div className="divide-y divide-[#222222]">
                      {perms.map((p) => {
                        const grant = tplGrants[p.key];
                        return (
                          <div key={p.key} className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <div className="text-xs font-semibold text-white">{p.key}</div>
                              <div className="text-[11px] text-zinc-500">{p.description}</div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <div className="inline-flex rounded-lg bg-[#111111] border border-[#292929] p-0.5 text-[11px]">
                                <button
                                  type="button"
                                  onClick={() => toggleTplGrant(p.key, null)}
                                  className={`px-2.5 py-1 rounded cursor-pointer ${!grant ? "bg-[#262626] text-white" : "text-zinc-500"}`}
                                >
                                  Unset
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleTplGrant(p.key, "ALLOW")}
                                  className={`px-2.5 py-1 rounded cursor-pointer ${grant?.effect === "ALLOW" ? "bg-emerald-600 text-white font-semibold" : "text-zinc-500"}`}
                                >
                                  Allow
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleTplGrant(p.key, "DENY")}
                                  className={`px-2.5 py-1 rounded cursor-pointer ${grant?.effect === "DENY" ? "bg-red-600 text-white font-semibold" : "text-zinc-500"}`}
                                >
                                  Deny
                                </button>
                              </div>
                              {p.scopeCapable && grant?.effect === "ALLOW" && (
                                <select
                                  value={grant.scope}
                                  onChange={(e) => setTplScope(p.key, e.target.value)}
                                  className="h-7 px-2 rounded-lg bg-[#111111] border border-[#2a2a2a] text-[11px] text-zinc-200"
                                >
                                  <option value="all">All</option>
                                  <option value="department">Department</option>
                                  <option value="assigned">Assigned</option>
                                  <option value="own">Own Only</option>
                                </select>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => setEditingTplId(null)}
                  className="px-4 py-2 rounded-lg bg-[#1f1f1f] text-zinc-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={saveTemplate}
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-400 text-black text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Role Template"}
                </button>
              </div>
            </div>
          ) : tab === "templates" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {templates.map((tpl) => {
                const allowCount = (tpl.grants || []).filter((g) => g.effect === "ALLOW").length;
                const denyCount = (tpl.grants || []).filter((g) => g.effect === "DENY").length;
                return (
                  <div key={tpl.id} className="rounded-xl bg-[#181818] border border-[#262626] p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-white flex items-center gap-2">
                            {tpl.name}
                            {tpl.department && (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-[#242424] text-zinc-300 border border-[#333]">
                                {tpl.department}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-400 mt-1">{tpl.description || "Custom role template"}</p>
                        </div>
                        <span className="text-[11px] font-semibold text-orange-400 shrink-0">
                          {tpl.assigned_count} user{tpl.assigned_count === 1 ? "" : "s"}
                        </span>
                      </div>
                      <div className="flex gap-3 mt-3 text-[11px] text-zinc-500">
                        <span className="text-emerald-400">{allowCount} Allowed</span>
                        {denyCount > 0 && <span className="text-red-400">{denyCount} Denied</span>}
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#232323]">
                      <button
                        onClick={() => deleteTemplate(tpl)}
                        className="px-3 py-1.5 rounded-lg text-xs text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        Delete
                      </button>
                      <button
                        onClick={() => startEditTemplate(tpl)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#232323] hover:bg-[#2d2d2d] text-xs font-semibold text-white cursor-pointer"
                      >
                        Edit &amp; Assign
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="rounded-xl bg-[#181818] border border-[#262626] p-5 space-y-4">
                <div className="text-xs font-bold text-white">Create Conditional ABAC Policy</div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    value={polName}
                    onChange={(e) => setPolName(e.target.value)}
                    placeholder="Policy name (e.g. Cap Dev Invoice Amount)"
                    className="h-9 px-3 rounded-lg bg-[#111111] border border-[#2a2a2a] text-xs text-white"
                  />
                  <select
                    value={polEffect}
                    onChange={(e) => setPolEffect(e.target.value)}
                    className="h-9 px-3 rounded-lg bg-[#111111] border border-[#2a2a2a] text-xs text-white"
                  >
                    <option value="DENY">DENY</option>
                    <option value="ALLOW">ALLOW</option>
                  </select>
                  <input
                    type="number"
                    value={polPriority}
                    onChange={(e) => setPolPriority(e.target.value)}
                    placeholder="Priority (100)"
                    className="h-9 px-3 rounded-lg bg-[#111111] border border-[#2a2a2a] text-xs text-white"
                  />
                  <input
                    value={polResource}
                    onChange={(e) => setPolResource(e.target.value)}
                    placeholder="Resource (*, leads, projects, finance)"
                    className="h-9 px-3 rounded-lg bg-[#111111] border border-[#2a2a2a] text-xs text-white"
                  />
                  <input
                    value={polAction}
                    onChange={(e) => setPolAction(e.target.value)}
                    placeholder="Action (*, read, create, approve)"
                    className="h-9 px-3 rounded-lg bg-[#111111] border border-[#2a2a2a] text-xs text-white"
                  />
                  <select
                    value={polSubjectDept}
                    onChange={(e) => setPolSubjectDept(e.target.value)}
                    className="h-9 px-3 rounded-lg bg-[#111111] border border-[#2a2a2a] text-xs text-white"
                  >
                    <option value="">Any Department</option>
                    <option value="Development">Development</option>
                    <option value="Sales">Sales</option>
                    <option value="Finance">Finance</option>
                    <option value="HR">HR</option>
                  </select>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <input
                    type="number"
                    value={polMaxAmount}
                    onChange={(e) => setPolMaxAmount(e.target.value)}
                    placeholder="Optional max deal_value constraint ($)"
                    className="h-9 px-3 rounded-lg bg-[#111111] border border-[#2a2a2a] text-xs text-white w-72"
                  />
                  <button
                    onClick={createPolicy}
                    disabled={saving}
                    className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-400 text-black text-xs font-bold cursor-pointer"
                  >
                    Add ABAC Policy
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {policies.length === 0 ? (
                  <p className="text-xs text-zinc-500 text-center py-6">No custom ABAC policies yet.</p>
                ) : (
                  policies.map((pol) => (
                    <div
                      key={pol.id}
                      className="rounded-xl bg-[#181818] border border-[#252525] px-4 py-3 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2 text-xs font-bold text-white">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] ${
                              pol.effect === "DENY"
                                ? "bg-red-500/20 text-red-400"
                                : "bg-emerald-500/20 text-emerald-400"
                            }`}
                          >
                            {pol.effect}
                          </span>
                          <span>{pol.name}</span>
                          <span className="text-zinc-500 font-normal">
                            ({pol.resource}:{pol.action} · Priority {pol.priority})
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-500 mt-1">
                          Subject: {JSON.stringify(pol.subject_match)} · Resource: {JSON.stringify(pol.resource_match)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => togglePolicy(pol)}
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                            pol.enabled ? "bg-emerald-500/15 text-emerald-300" : "bg-zinc-800 text-zinc-500"
                          }`}
                        >
                          {pol.enabled ? "Enabled" : "Disabled"}
                        </button>
                        <button
                          onClick={() => deletePolicy(pol.id)}
                          className="text-red-400 hover:text-red-300 text-xs px-2 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function UserAccessModal({ targetUser, onClose, onSaved }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [templates, setTemplates] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [effectivePerms, setEffectivePerms] = useState({});
  const [roleTemplateId, setRoleTemplateId] = useState("");
  const [approvalLimit, setApprovalLimit] = useState("");
  const [regions, setRegions] = useState("");
  const [overrideEdits, setOverrideEdits] = useState({});

  const [simPerm, setSimPerm] = useState("leads:read");
  const [simResult, setSimResult] = useState(null);

  const loadUserAccess = useCallback(async () => {
    if (!targetUser?.id) return;
    setLoading(true);
    setError("");
    try {
      const [permRes, tplRes] = await Promise.all([
        fetch(`/api/users/${targetUser.id}/permissions`).then((r) => r.json()),
        fetch("/api/role-templates").then((r) => r.json()),
      ]);
      if (!permRes.success) throw new Error(permRes.error || "Failed to load user access");

      setTemplates(tplRes.templates || []);
      setCatalog(permRes.catalog || []);
      setEffectivePerms(permRes.permissions || {});
      setRoleTemplateId(permRes.user?.role_template_id || "");
      const attrs = permRes.user?.abac_attributes || {};
      setApprovalLimit(attrs.approval_limit !== undefined ? String(attrs.approval_limit) : "");
      setRegions(Array.isArray(attrs.regions) ? attrs.regions.join(", ") : "");

      const ovMap = {};
      for (const ov of permRes.overrides || []) {
        ovMap[ov.permission_key] = {
          effect: ov.effect,
          scope: ov.scope || "all",
          expiryPreset: "",
          expires_at: ov.expires_at || null,
          reason: ov.reason || "",
        };
      }
      setOverrideEdits(ovMap);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [targetUser?.id]);

  useEffect(() => {
    loadUserAccess();
  }, [loadUserAccess]);

  if (!targetUser) return null;

  function setOverrideState(key, effect) {
    setOverrideEdits((prev) => {
      if (effect === "INHERIT") {
        return { ...prev, [key]: { effect: "INHERIT", scope: "all", expiryPreset: "", reason: "" } };
      }
      return {
        ...prev,
        [key]: {
          effect,
          scope: prev[key]?.scope || "all",
          expiryPreset: prev[key]?.expiryPreset || "",
          expires_at: computeExpiryIso(prev[key]?.expiryPreset || ""),
          reason: prev[key]?.reason || "",
        },
      };
    });
  }

  function updateOverrideField(key, field, value) {
    setOverrideEdits((prev) => {
      const cur = prev[key] || { effect: "ALLOW", scope: "all", expiryPreset: "" };
      const next = { ...cur, [field]: value };
      if (field === "expiryPreset") {
        next.expires_at = computeExpiryIso(value);
      }
      return { ...prev, [key]: next };
    });
  }

  async function saveChanges() {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const abac_attributes = {};
      if (approvalLimit !== "") abac_attributes.approval_limit = Number(approvalLimit);
      if (regions.trim()) {
        abac_attributes.regions = regions.split(",").map((s) => s.trim()).filter(Boolean);
      }

      const overrides = Object.entries(overrideEdits).map(([permission_key, cfg]) => ({
        permission_key,
        effect: cfg.effect,
        scope: cfg.scope || "all",
        expires_at: cfg.expires_at || null,
        reason: cfg.reason || null,
      }));

      const res = await fetch(`/api/users/${targetUser.id}/permissions`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role_template_id: roleTemplateId,
          abac_attributes,
          overrides,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save overrides");

      setEffectivePerms(data.permissions || {});
      setSuccess("User role template, attributes, and custom overrides applied immediately.");
      onSaved?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function runExplain() {
    setSimResult(null);
    try {
      const res = await fetch(`/api/users/${targetUser.id}/permissions/explain`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permission_key: simPerm }),
      });
      const data = await res.json();
      if (res.ok) setSimResult(data.decision);
    } catch {}
  }

  const grouped = groupCatalog(catalog);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[92vh] bg-[#141414] border border-[#262626] rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#242424] shrink-0">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <span className="material-symbols-outlined text-orange-400">shield_person</span>
              Custom Access &amp; Overrides · {targetUser.name}
            </h3>
            <p className="text-xs text-zinc-400">
              {targetUser.email} · Base Role: {targetUser.role}
              {targetUser.sub_role_name ? ` · Sub-Role: ${targetUser.sub_role_name}` : ""}
            </p>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white cursor-pointer">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
              {error}
            </div>
          )}
          {success && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
              {success}
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-sm text-zinc-500">Loading user permissions...</div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-xl bg-[#181818] border border-[#262626] p-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-zinc-300">Role Template</label>
                  <select
                    value={roleTemplateId}
                    onChange={(e) => setRoleTemplateId(e.target.value)}
                    className="h-10 px-3 rounded-lg bg-[#111111] border border-[#2a2a2a] text-sm text-white"
                  >
                    <option value="">None (Use RBAC Department Defaults)</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} {t.department ? `(${t.department})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-zinc-300">Approval Limit ($)</label>
                  <input
                    type="number"
                    value={approvalLimit}
                    onChange={(e) => setApprovalLimit(e.target.value)}
                    placeholder="e.g. 5000"
                    className="h-10 px-3 rounded-lg bg-[#111111] border border-[#2a2a2a] text-sm text-white"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-zinc-300">Assigned Regions (ABAC)</label>
                  <input
                    value={regions}
                    onChange={(e) => setRegions(e.target.value)}
                    placeholder="e.g. NA, EMEA"
                    className="h-10 px-3 rounded-lg bg-[#111111] border border-[#2a2a2a] text-sm text-white"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[#111111] border border-[#242424] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-xs font-semibold text-zinc-400 shrink-0">Explain Permission:</span>
                  <select
                    value={simPerm}
                    onChange={(e) => setSimPerm(e.target.value)}
                    className="h-8 px-2.5 rounded-lg bg-[#1a1a1a] border border-[#2a2a2a] text-xs text-white flex-1 max-w-xs"
                  >
                    {catalog.map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.key}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={runExplain}
                    className="px-3 py-1.5 rounded-lg bg-[#222222] hover:bg-[#2c2c2c] text-xs font-semibold text-white cursor-pointer"
                  >
                    Simulate
                  </button>
                </div>
                {simResult && (
                  <div className="text-xs">
                    <span className={simResult.allowed ? "text-emerald-400 font-bold" : "text-red-400 font-bold"}>
                      {simResult.allowed ? `ALLOWED (${simResult.scope})` : "DENIED"}
                    </span>
                    <span className="text-zinc-400 ml-2">{simResult.reason}</span>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {grouped.map(([modName, perms]) => (
                  <div key={modName} className="rounded-xl bg-[#181818] border border-[#252525] overflow-hidden">
                    <div className="px-4 py-2.5 bg-[#1d1d1d] border-b border-[#262626] text-xs font-bold text-white">
                      {modName}
                    </div>
                    <div className="divide-y divide-[#222222]">
                      {perms.map((p) => {
                        const eff = effectivePerms[p.key];
                        const edit = overrideEdits[p.key];
                        const mode = edit?.effect || "INHERIT";

                        return (
                          <div key={p.key} className="px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-semibold text-white">{p.key}</span>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                    eff?.allowed
                                      ? "bg-emerald-500/15 text-emerald-300"
                                      : "bg-zinc-800 text-zinc-500"
                                  }`}
                                >
                                  {eff?.allowed ? `Effective: Allow (${eff.scope || "all"})` : "Effective: Deny"}
                                </span>
                                <span className="text-[10px] text-zinc-500">{eff?.reason}</span>
                              </div>
                              <div className="text-[11px] text-zinc-500 mt-0.5">{p.description}</div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <div className="inline-flex rounded-lg bg-[#111111] border border-[#292929] p-0.5 text-[11px]">
                                <button
                                  type="button"
                                  onClick={() => setOverrideState(p.key, "INHERIT")}
                                  className={`px-2.5 py-1 rounded cursor-pointer ${
                                    mode === "INHERIT" ? "bg-[#262626] text-white font-semibold" : "text-zinc-500"
                                  }`}
                                >
                                  Inherit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setOverrideState(p.key, "ALLOW")}
                                  className={`px-2.5 py-1 rounded cursor-pointer ${
                                    mode === "ALLOW" ? "bg-emerald-600 text-white font-semibold" : "text-zinc-500"
                                  }`}
                                >
                                  Allow
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setOverrideState(p.key, "DENY")}
                                  className={`px-2.5 py-1 rounded cursor-pointer ${
                                    mode === "DENY" ? "bg-red-600 text-white font-semibold" : "text-zinc-500"
                                  }`}
                                >
                                  Deny
                                </button>
                              </div>

                              {mode === "ALLOW" && p.scopeCapable && (
                                <select
                                  value={edit?.scope || "all"}
                                  onChange={(e) => updateOverrideField(p.key, "scope", e.target.value)}
                                  className="h-7 px-2 rounded-lg bg-[#111111] border border-[#2a2a2a] text-[11px] text-zinc-200"
                                >
                                  <option value="all">All</option>
                                  <option value="department">Department</option>
                                  <option value="assigned">Assigned</option>
                                  <option value="own">Own Only</option>
                                </select>
                              )}

                              {(mode === "ALLOW" || mode === "DENY") && (
                                <select
                                  value={edit?.expiryPreset || ""}
                                  onChange={(e) => updateOverrideField(p.key, "expiryPreset", e.target.value)}
                                  className="h-7 px-2 rounded-lg bg-[#111111] border border-[#2a2a2a] text-[11px] text-zinc-200"
                                >
                                  {EXPIRY_PRESETS.map((pr) => (
                                    <option key={pr.label} value={pr.value}>
                                      {pr.label}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[#242424] flex items-center justify-end gap-3 shrink-0 bg-[#121212]">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#1f1f1f] text-zinc-300 text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
          <button
            onClick={saveChanges}
            disabled={saving || loading}
            className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-400 text-black text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {saving ? "Applying..." : "Save Custom Access"}
          </button>
        </div>
      </div>
    </div>
  );
}

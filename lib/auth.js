import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { query } from "./db";

const COOKIE_NAME = "clarity_token";
const TOKEN_EXPIRY = "7d";

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not defined in environment");
  return new TextEncoder().encode(secret);
}

export async function signToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRY)
    .sign(getSecret());
}

export async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    return payload;
  } catch {
    return null;
  }
}

export async function setTokenCookie(token) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearTokenCookie() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", { maxAge: 0, path: "/" });
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload?.id) return null;

  try {
    if (payload.jti) {
      const { rows: sessRows } = await query(
        "SELECT id FROM user_sessions WHERE id = $1 AND user_id = $2 AND active = TRUE AND expires_at > NOW() LIMIT 1",
        [payload.jti, payload.id]
      );
      if (sessRows.length === 0) return null;
    }

    const { rows } = await query(
      `SELECT u.id, u.name, u.email, u.role, u.status, u.first_login, u.profile_completed,
              COALESCE(u.perm_version, 1) AS perm_version,
              ud.department, ud.designation,
              ud.role_template_id, ud.abac_attributes,
              rt.name AS role_template_name,
              sr.department AS sub_role_dept, sr.name AS sub_role_name
       FROM users u
       LEFT JOIN user_details ud ON ud.user_id = u.id
       LEFT JOIN role_templates rt ON rt.id = ud.role_template_id
       LEFT JOIN sub_roles sr ON sr.id = ud.sub_role_id
       WHERE u.id = $1 LIMIT 1`,
      [payload.id]
    ).catch(async () => {
      return query(
        `SELECT u.id, u.name, u.email, u.role, u.status, u.first_login, u.profile_completed,
                ud.department, ud.designation,
                sr.department AS sub_role_dept, sr.name AS sub_role_name
         FROM users u
         LEFT JOIN user_details ud ON ud.user_id = u.id
         LEFT JOIN sub_roles sr ON sr.id = ud.sub_role_id
         WHERE u.id = $1 LIMIT 1`,
        [payload.id]
      );
    });
    const live = rows[0];
    if (!live || live.status === "Inactive") return null;

    return {
      ...payload,
      id: live.id,
      name: live.name,
      email: live.email,
      role: live.role,
      first_login: live.first_login,
      profile_completed: live.profile_completed,
      perm_version: live.perm_version || 1,
      department: live.department || null,
      designation: live.designation || null,
      role_template_id: live.role_template_id || null,
      role_template_name: live.role_template_name || null,
      abac_attributes: live.abac_attributes || {},
      sub_role_dept: live.sub_role_dept || null,
      sub_role_name: live.sub_role_name || null,
    };
  } catch (err) {
    if (err?.code === "42P01") {
      return payload;
    }
    return null;
  }
}

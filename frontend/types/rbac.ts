export interface RoleSummary {
  id: string;
  code: string;
  name: string;
  builtIn: boolean;
}

export interface UserSummary {
  id: string;
  login: string;
  fullName: string;
  role: string;
  roleName: string;
  teacherId: string | null;
  teacherName: string | null;
}

export interface UserPayload {
  fullName: string;
  login: string;
  password: string;
  role: string;
  teacherId: string | null;
}

export interface PermissionItem {
  sectionCode: string;
  label: string;
  hasAccess: boolean;
}

export interface RolePermissions {
  roleId: string;
  roleCode: string;
  roleName: string;
  permissions: PermissionItem[];
}

export interface RolePermissionsPayload {
  permissions: Array<{
    sectionCode: string;
    hasAccess: boolean;
  }>;
}

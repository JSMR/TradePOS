export type PermissionKey =
  | "can_sell"
  | "can_issue_remission"
  | "can_issue_electronic_doc"
  | "can_void_or_credit_note"
  | "can_apply_discount"
  | "can_view_cost"
  | "can_manage_inventory"
  | "can_manage_branches_and_cash"
  | "can_manage_users_roles"
  | "can_manage_integrations"
  | "can_manage_privacy_requests";

export type RolePermissions = Record<PermissionKey, boolean>;

export const ALL_PERMISSIONS_ENABLED: RolePermissions = {
  can_sell: true,
  can_issue_remission: true,
  can_issue_electronic_doc: true,
  can_void_or_credit_note: true,
  can_apply_discount: true,
  can_view_cost: true,
  can_manage_inventory: true,
  can_manage_branches_and_cash: true,
  can_manage_users_roles: true,
  can_manage_integrations: true,
  can_manage_privacy_requests: true,
};

export const ALL_PERMISSIONS_DISABLED: RolePermissions = {
  can_sell: false,
  can_issue_remission: false,
  can_issue_electronic_doc: false,
  can_void_or_credit_note: false,
  can_apply_discount: false,
  can_view_cost: false,
  can_manage_inventory: false,
  can_manage_branches_and_cash: false,
  can_manage_users_roles: false,
  can_manage_integrations: false,
  can_manage_privacy_requests: false,
};

export const DEFAULT_ROLE_TEMPLATES: Record<"admin" | "seller" | "warehouse", RolePermissions> = {
  admin: { ...ALL_PERMISSIONS_ENABLED },
  seller: {
    ...ALL_PERMISSIONS_DISABLED,
    can_sell: true,
    can_issue_remission: true,
  },
  warehouse: {
    ...ALL_PERMISSIONS_DISABLED,
    can_issue_remission: true,
    can_manage_inventory: true,
  },
};

export function hasPermission(
  permissions: Partial<RolePermissions> | null | undefined,
  key: PermissionKey
): boolean {
  if (!permissions) return false;
  return Boolean(permissions[key]);
}
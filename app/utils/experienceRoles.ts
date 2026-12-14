export const experienceRoles = ['all', 'backend', 'fullstack', 'frontend', 'forward-deployed'] as const

export type ExperienceRole = typeof experienceRoles[number]
export type RoleMatch = Exclude<ExperienceRole, 'all'>

export function matchesRole(roles: readonly RoleMatch[], selectedRole: ExperienceRole) {
  return selectedRole === 'all' || roles.includes(selectedRole)
}

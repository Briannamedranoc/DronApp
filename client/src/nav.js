export function homeForRole(role) {
  if (role === "estudiante") return "/inicio";
  if (role === "docente") return "/inicio";
  if (role === "usuario") return "/inicio";
  if (role === "direccion") return "/inicio";
  if (role === "administrador") return "/admin";
  if (role === "sistemas") return "/sistemas";
  if (role === "operador") return "/operador";
  return "/login";
}

// Entorno mínimo para importar los módulos del backend en pruebas unitarias.
process.env.JWT_SECRET ??= "unit-test-secret";
process.env.PUBLIC_BACKEND_URL ??= "";

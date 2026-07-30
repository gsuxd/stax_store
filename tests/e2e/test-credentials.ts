// Credenciales sembradas por `yarn db:seed`. Mantener en sync con .env.test.
export const ADMIN_USER = {
  email: process.env.SEED_SUPERADMIN_EMAIL ?? 'superadmin@stax.test',
  password: process.env.SEED_SUPERADMIN_PASSWORD ?? 'SuperAdmin#12345',
  role: 'superadmin' as const,
}

export const NON_SUPERADMIN_USER = {
  email: process.env.SEED_ADMIN_EMAIL ?? 'admin@stax.test',
  password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin#12345',
  role: 'admin' as const,
}

export const CUSTOMER_USER = {
  email: process.env.SEED_CUSTOMER_EMAIL ?? 'cliente@stax.test',
  password: process.env.SEED_CUSTOMER_PASSWORD ?? 'Cliente#12345',
  dni: process.env.SEED_CUSTOMER_DNI ?? 'V-12345678',
}

// Datos de prueba para registro nuevo (se crean en cada test que los necesite).
export const TEST_REGISTRATION = {
  email: 'nuevo-cliente@stax.test',
  password: 'NuevoCli#12345',
  fullName: 'Cliente Nuevo E2E',
  dni: 'V-99999999',
  phone: '+584149999999',
  shippingAddress: 'Av. E2E, Caracas',
}

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const tenants = [
  { nombre: 'María Guadalupe López Hernández', telefono: '55-1234-5678', email: 'maria.lopez@email.com', documentoId: 'LOHM850512HDFPRN00', montoRenta: 8500, fechaIngreso: new Date('2025-03-01'), estado: 'ACTIVO' },
  { nombre: 'José Ramón García Morales', telefono: '55-2345-6789', email: 'jose.garcia@email.com', documentoId: 'GAMR880720HDFRRN01', montoRenta: 7200, fechaIngreso: new Date('2024-11-15'), estado: 'ACTIVO' },
  { nombre: 'Ana María Fernández Vega', telefono: '55-3456-7890', email: 'ana.fernandez@email.com', documentoId: 'FEVA920315MDFNNL02', montoRenta: 9500, fechaIngreso: new Date('2025-06-01'), estado: 'ACTIVO' },
  { nombre: 'Carlos Enrique Martínez Ruiz', telefono: '55-4567-8901', email: 'carlos.martinez@email.com', documentoId: 'MRRC910825HDFTSN03', montoRenta: 6800, fechaIngreso: new Date('2024-08-01'), estado: 'ACTIVO' },
  { nombre: 'Sofia Guadalupe Torres Jiménez', telefono: '55-5678-9012', email: 'sofia.torres@email.com', documentoId: 'TOJS940203MDFRRM04', montoRenta: 11000, fechaIngreso: new Date('2025-01-15'), estado: 'ACTIVO' },
  { nombre: 'Fernando Alejandro Díaz Rivera', telefono: '55-6789-0123', email: 'fernando.diaz@email.com', documentoId: 'DIRF860510HDFZVN05', montoRenta: 7800, fechaIngreso: new Date('2024-05-01'), estado: 'ACTIVO' },
  { nombre: 'Lucía Patricia Sánchez Castro', telefono: '55-7890-1234', email: 'lucia.sanchez@email.com', documentoId: 'SACL971112MDFNST06', montoRenta: 6200, fechaIngreso: new Date('2025-04-01'), estado: 'ACTIVO' },
  { nombre: 'Roberto Carlos Mendoza Ortiz', telefono: '55-8901-2345', email: 'roberto.mendoza@email.com', documentoId: 'MEOR830918HDFNTN07', montoRenta: 8900, fechaIngreso: new Date('2024-02-01'), estado: 'ACTIVO' },
  { nombre: 'Carmen Rosa Flores Delgado', telefono: '55-9012-3456', email: 'carmen.flores@email.com', documentoId: 'FLDC990721MDFSLR08', montoRenta: 5500, fechaIngreso: new Date('2025-07-01'), estado: 'ACTIVO' },
  { nombre: 'Alejandro Daniel Vázquez Gómez', telefono: '55-0123-4567', email: 'alejandro.vazquez@email.com', documentoId: 'VZGL870415HDFCZM09', montoRenta: 7500, fechaIngreso: new Date('2024-09-01'), estado: 'ACTIVO' },
];

const apartments = [
  { numero: '101', piso: 1, habitaciones: 1, estado: 'OCUPADO' },
  { numero: '102', piso: 1, habitaciones: 2, estado: 'OCUPADO' },
  { numero: '103', piso: 1, habitaciones: 1, estado: 'OCUPADO' },
  { numero: '201', piso: 2, habitaciones: 2, estado: 'OCUPADO' },
  { numero: '202', piso: 2, habitaciones: 1, estado: 'OCUPADO' },
  { numero: '203', piso: 2, habitaciones: 3, estado: 'OCUPADO' },
  { numero: '301', piso: 3, habitaciones: 2, estado: 'OCUPADO' },
  { numero: '302', piso: 3, habitaciones: 1, estado: 'OCUPADO' },
  { numero: '303', piso: 3, habitaciones: 2, estado: 'OCUPADO' },
  { numero: '401', piso: 4, habitaciones: 3, estado: 'OCUPADO' },
];

async function main() {
  console.log('🔄 Verificando edificios existentes...');
  
  let building = await prisma.building.findFirst();
  
  if (!building) {
    console.log('📦 Creando edificio demo...');
    building = await prisma.building.create({
      data: {
        nombre: 'Edificio Principal',
        direccion: 'Av. Insurgentes Sur #1234, CDMX',
        notas: 'Edificio con 4 pisos, 10 departamentos',
      },
    });
  }

  console.log(`✅ Edificio: ${building.nombre} (${building.id})`);

  // Crear 10 apartamentos si no existen
  console.log('🏠 Creando apartamentos...');
  const createdApartments = [];
  for (let i = 0; i < apartments.length; i++) {
    const apt = apartments[i];
    let existingApt = await prisma.apartment.findFirst({
      where: { numero: apt.numero, buildingId: building.id }
    });
    
    if (!existingApt) {
      existingApt = await prisma.apartment.create({
        data: {
          numero: apt.numero,
          piso: apt.piso,
          habitaciones: apt.habitaciones,
          estado: apt.estado,
          buildingId: building.id,
        },
      });
    }
    createdApartments.push(existingApt);
    console.log(`   ${apt.numero} - ${apt.estado}`);
  }

  // Verificar inquilinos existentes
  const existingTenants = await prisma.tenant.count();
  if (existingTenants >= 10) {
    console.log(`\n⚠️ Ya existen ${existingTenants} inquilinos. Saltando creación.`);
    console.log('💡 Para recrear, elimina los inquilinos existentes primero.');
    return;
  }

  // Crear inquilinos
  console.log('\n👥 Creando 10 inquilinos...');
  
  for (let i = 0; i < tenants.length; i++) {
    const tenant = tenants[i];
    const apartment = createdApartments[i];

    // Verificar si ya existe un inquilino activo en este apartamento
    const existingTenant = await prisma.tenant.findFirst({
      where: { apartmentId: apartment.id, estado: 'ACTIVO' }
    });

    if (existingTenant) {
      console.log(`   ${tenant.nombre} - Ya existe inquilino en ${apartment.numero}, saltando`);
      continue;
    }

    const newTenant = await prisma.tenant.create({
      data: {
        nombre: tenant.nombre,
        telefono: tenant.telefono,
        email: tenant.email,
        documentoId: tenant.documentoId,
        fechaIngreso: tenant.fechaIngreso,
        montoRenta: tenant.montoRenta,
        estado: tenant.estado,
        apartmentId: apartment.id,
      },
    });

    // Crear algunos pagos de ejemplo (historial de 3 meses)
    const paymentMonths = [
      { mes: '2026-05', monto: tenant.montoRenta, fecha: new Date('2026-05-03') },
      { mes: '2026-06', monto: tenant.montoRenta, fecha: new Date('2026-06-04') },
      { mes: '2026-07', monto: Math.floor(tenant.montoRenta * 0.5), fecha: new Date('2026-07-10') }, // Pago parcial este mes
    ];

    for (const pm of paymentMonths) {
      await prisma.payment.create({
        data: {
          tenantId: newTenant.id,
          monto: pm.monto,
          fecha: pm.fecha,
          mesCorrespondiente: pm.mes,
          estado: pm.monto >= tenant.montoRenta ? 'PAGADO' : 'PAGADO', // Todos como PAGADO para el historial
        },
      });
    }

    console.log(`   ✅ ${tenant.nombre} - Depto ${apartment.numero} - $${tenant.montoRenta}/mes`);
  }

  console.log('\n✨ Seed completado!');
  console.log('\n📊 Resumen:');
  console.log(`   Edificio: ${building.nombre}`);
  console.log(`   Apartamentos: ${createdApartments.length}`);
  
  const totalTenants = await prisma.tenant.count();
  console.log(`   Inquilinos: ${totalTenants}`);
  
  const totalIncome = await prisma.tenant.aggregate({
    where: { estado: 'ACTIVO' },
    _sum: { montoRenta: true }
  });
  console.log(`   Renta mensual total: $${totalIncome._sum.montoRenta?.toLocaleString() ?? 0}`);
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

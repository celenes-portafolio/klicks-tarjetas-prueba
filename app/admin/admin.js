// Klicks admin panel — Supabase login (single admin profile, full permissions), RLS does the protecting.
import { PUBLIC, functionsUrl, money, slugify } from '../shared/config.js';
import { renderCard, renderVCard } from '../shared/card-renderer.js';

const DEMO = false;
/* The Supabase client is loaded only when it is needed (never in the test version), from a CDN that the hosted preview allows. */
const SUPABASE_ESM = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
let sb = null;
const SIGN_IN = '../account/index.html';   // unified sign-in for customers and administrators
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// the language chosen in this panel; if none was chosen here, the builder's (same browser)
let lang = (() => { try { const own = localStorage.getItem('klicks-admin-lang'); if (own) return own; const l = JSON.parse(localStorage.getItem('klicksBuilderV2') || 'null')?.UI?.lang; return l === 'en' || l === 'es' ? l : 'es'; } catch { return 'es'; } })();
let T = null;

const A = {
  es: {
    orderCol: 'Pedido', orderN: (r) => `Pedido ${r}`, placed: (d) => `Realizado el ${d}`, custOrder: 'Cliente y pedido', business: 'Negocio', payFul: 'Pago y preparación', total: 'Total', paid: 'Pagado', payPend: 'Pendiente', cardPub: 'Publicación de la tarjeta', published: 'Publicada', notPublished: 'Sin publicar', notApplicable: 'No aplica',
    digCard: 'Tarjeta digital', digCardP: 'Acceso al flujo autorizado de edición y vista previa.', domSlug: 'Dominio / slug', pendingW: 'Pendiente', ordStatus: 'Estado del pedido', ordStatusP: 'Actualiza el estado operativo; queda un historial registrado.', noHist: 'Aún no hay cambios registrados.', cardPrev: 'Vista previa de la tarjeta', backOrders: 'Volver a pedidos',
    confStatus: (a, b) => `¿Cambiar el estado del pedido de «${a}» a «${b}»?`, ordersP: 'Seguimiento de pedidos de tarjetas digitales, pagos y publicación.', allOrders: 'Todos los pedidos', orderList: 'Lista de pedidos', searchOrder: 'Buscar cliente o pedido…', allStatuses: 'Todos los estados', lastDays: (n) => `Últimos ${n} días`, allDates: 'Todas las fechas',
    custBiz: 'Cliente / negocio', noOrders: 'Ningún pedido coincide con estos filtros.', showing: (n, all) => `Mostrando ${n} de ${all} pedidos`, prev: 'Anterior', next: 'Siguiente',
    enqP: 'Solicitudes de servicios y presupuestos en un solo lugar.', EQT: { new: 'Nuevas', progress: 'En curso', quote: 'Presupuesto enviado', closed: 'Cerradas' }, enqList: 'Lista de consultas', searchEnq: 'Buscar negocio, correo o referencia…', allTypes: 'Todos los tipos', noEnq: 'Ninguna consulta coincide con estos filtros.', showingE: (n, all) => `Mostrando ${n} de ${all} consultas`,
    enqN: (r) => `Consulta ${r}`, contactD: 'Datos de contacto', contact: 'Contacto', langL: 'Idioma', reqD: 'Detalle de la solicitud', service: 'Servicio', intNotes: 'Notas internas', intNotesP: 'Solo las ven las administradoras. Nunca se envían al cliente.', notePh: 'Añade una nota para el equipo de Klicks…', saveNote: 'Guardar nota',
    statusQuote: 'Estado y presupuesto', enqStatus: 'Estado de la consulta', prepQuote: 'Preparar presupuesto', quoteNote: 'Preparar presupuesto abre un correo al cliente; no se envía nada hasta que lo envíes tú.', backEnq: 'Volver a consultas',
    custP: 'Cuentas de clientes, tarjetas digitales y solicitudes.', activeAcc: 'Cuentas activas', draftCards: 'Tarjetas en borrador', changeReq: 'Solicitudes de cambio', custList: 'Lista de clientes', searchCust: 'Buscar nombre, negocio o correo…', faA: 'Todas las cuentas', fcA: 'Todas las tarjetas', fpA: 'Todos los planes',
    cardsN: 'Tarjetas', changesN: 'Cambios', joined: 'Alta', showingC: (n, all) => `Mostrando ${n} de ${all} clientes`, custN: (id) => `Cliente ${id}`, accInfo: 'Información de la cuenta', cardSt: 'Estado de la tarjeta', viewOrder: 'Ver pedido', ordBill: 'Pedidos y facturación', viewOrders: 'Ver pedidos', openReq: 'Solicitudes abiertas', remaining: (n) => `quedan ${n}`, viewReq: 'Ver solicitudes', backCust: 'Volver a clientes',
    prodP: 'Accesorios físicos, precios, disponibilidad y orden de presentación.', curCat: 'Catálogo actual', current: 'Actuales', v2p: 'Productos V2', legacyP: 'Productos anteriores', prodCat: 'Catálogo de productos', searchProd: 'Buscar nombre o SKU…', catalogue: 'Catálogo', allProd: 'Todos los productos', inactive: 'Inactivo', product: 'Producto', yes: 'Sí', no: 'No',
    noProd: 'Ningún producto coincide con estos filtros.', prodNote: 'Los productos inactivos no se muestran al cliente. Los pedidos antiguos conservan su copia de nombre y precio.', nOfP: (n, all, tot) => `${n} de ${all} productos · ${tot} en el catálogo`,
    editProd: 'Editar producto', prodDet: 'Datos del producto', nameEn: 'Nombre (EN)', nameEs: 'Nombre (ES)', prodPhoto: 'Foto del producto', photoOrig: 'Imagen original aprobada', photoNone: 'Sin foto todavía', photoRule: 'Usa la imagen original aprobada del producto.', photoV2: 'Las fotos V2 forman parte del catálogo aprobado (app/accessories) y se cambian allí.', changePhoto: 'Cambiar foto',
    descs: 'Descripciones', descEn: 'Descripción (EN)', descEs: 'Descripción (ES)', availPrice: 'Disponibilidad y precio', dispOrder: 'Orden de presentación', nfcOn: 'Con NFC', priceRule: 'Los precios son los valores configurados; cambiarlos es una decisión comercial.', prodNeed: 'Hacen falta los dos nombres y un precio válido.', backProd: 'Volver a productos',
    auditP: 'Actividad administrativa y cambios.', actHist: 'Historial de actividad', actHistP: 'Busca y filtra las acciones registradas.', searchAudit: 'Buscar acción o referencia…', allUsers: 'Todas las personas', allActions: 'Todas las acciones', dateTime: 'Fecha y hora', actor: 'Quién', entity: 'Elemento', reference: 'Referencia',
    noEvents: 'Ningún evento coincide con estos filtros.', readOnly: 'Historial de solo lectura. Nunca se registran contraseñas ni datos personales innecesarios.', showingA: (n, all) => `Mostrando ${n} de ${all} eventos`, noDetails: 'Sin más detalles.',
    ACT: { view_customer_dashboard: 'Panel del cliente consultado', admin_edit_customer_card: 'Tarjeta del cliente editada', admin_edit_customer_account: 'Cuenta del cliente editada', status: 'Consulta actualizada', notes: 'Nota de consulta guardada', purge: 'Limpieza de datos', ship: 'Pedido enviado', export: 'Datos del cliente exportados', erase_customer: 'Datos del cliente borrados', enquiry_status: 'Consulta actualizada' },
    ACTE: (e, v) => `${e} ${v}`, ACTV: { insert: 'creado', update: 'actualizado', delete: 'eliminado' },
    ENT: { orders: 'Pedido', customers: 'Cliente', customer: 'Cliente', products: 'Producto', enquiries: 'Consulta', settings: 'Ajuste', shipping_zones: 'Zona de envío', changes: 'Solicitud de cambio', admins: 'Administradora', system: 'Sistema' },
    soT: '¿Cerrar sesión?', soP: '¿Seguro que quieres cerrar la sesión del panel de administración de Klicks?',
    siT: 'Iniciar sesión', siP: 'Usa el mismo acceso que el panel de Klicks: escribe tu correo y abre el enlace que te enviamos.', siGo: 'Continuar al acceso', siPwd: 'Entrar con contraseña',
    demoT: 'VERSIÓN DE PRUEBAS', demoP: 'Privada · datos ficticios · no se guarda nada. Eliminar este acceso antes de publicar.', demoNA: 'No disponible en la versión de pruebas.',
    account: 'Cuenta', cards: 'Tarjeta digital', plan: 'Plan', faL: 'Cuenta', fcL: 'Tarjeta', fpL: 'Plan', noMatch: 'Ningún cliente coincide con estos filtros.', nOf: (n, all) => `${n} de ${all}`, free: 'Gratis',
    ACC: { verified: 'Verificada', unverified: 'Sin verificar', none: 'Sin cuenta' }, CARD: { published: 'Publicada', preparing: 'En preparación', inactive: 'Inactiva', none: 'Sin tarjeta' },
    viewAs: 'Ver panel del cliente', viewAsP: 'Abre el panel de este cliente en modo administrativo. Cada consulta y cada corrección quedan registradas en el registro de actividad con tu nombre y la hora.',
    cancel: 'Cancelar', close: 'Cerrar', saveCh: 'Guardar cambios', edit2: 'Editar', notConf: 'Sin configurar', notSet: 'Sin definir', enabled: 'Activa', disabled: 'Desactivada',
    TAB: { general: 'General', plans: 'Planes y precios', shipping: 'Envíos', legal: 'Legal', security: 'Seguridad', brand: 'Marca', advanced: 'Avanzado' },
    TT: { general: ['Configuración general', 'Datos de contacto y preferencias por defecto de Klicks.'], plans: ['Planes y precios', 'Opciones de compra, productos incluidos y cambios posteriores.'], shipping: ['Envíos', 'Zonas, tarifas y plazos de entrega de los productos físicos.'], legal: ['Legal', 'Términos, política de privacidad y versión de aceptación.'], security: ['Seguridad', 'Acceso de administradoras y plazos de conservación de datos.'], brand: ['Marca y sistema de diseño', 'Valores de marca globales dentro del sistema de diseño aprobado.'], advanced: ['Avanzado', 'Configuración técnica solo para administradoras autorizadas.'] },
    bizContact: 'Contacto del negocio', bizContactP: 'Datos de contacto que ven los clientes.', contactEmail: 'Correo de contacto', regional: 'Preferencias regionales', regionalP: 'Moneda por defecto de la tienda.', currency: 'Moneda', uiLang: 'Idioma de la interfaz',
    configured: 'Configurado', pending: 'Pendiente', priceGbp: 'Precio (GBP)', planCond: 'Condiciones del plan', editEnEs: 'Editar EN / ES', condSet: 'Condiciones: EN y ES configuradas', condNone: 'Condiciones: sin configurar',
    nfcIncl: 'Tarjetas NFC incluidas', qtyIncl: 'Cantidad incluida', availCol: 'Colores disponibles', COL: { white: 'Blanco', black: 'Negro' }, afterBuy: 'Cambios después de la compra', freeMonths: 'Periodo gratuito (meses)', freeCh: 'Cambios gratuitos', extraCh: 'Cambio adicional (£)',
    editCondT: 'Editar condiciones del plan', editCondP: 'Configura las condiciones que se muestran para este plan.', condRule: 'Se necesitan los dos idiomas. Deja ambos vacíos para mantenerlas sin configurar.', condBoth: 'Escribe las condiciones en inglés y en español, o deja ambos vacíos.',
    shipPref: 'Preferencias de envío', defCountry: 'País por defecto', shipOnly: 'Las tarifas solo se aplican a los accesorios físicos.', zonesP: 'Disponibilidad, transportista, tarifas y plazos.', coverage: 'Cobertura', delivery: 'Entrega', nZones: (n) => `${n} zona${n === 1 ? '' : 's'}`, winPend: 'Plazos de entrega pendientes de configurar',
    editZoneT: 'Editar zona de envío', editZoneP: 'Revisa los datos de entrega antes de guardar.', zoneName: 'Nombre de la zona', carrierSvc: 'Transportista / servicio', estDelivery: 'Plazo estimado', citiesCov: 'Ciudades (separadas por comas)', citiesT: 'Ciudades', citiesH: 'Deja este campo vacío para que sea la tarifa general del país: se cobra en las ciudades que no están en ninguna lista. Solo puede haber una activa por país.', zAmount: 'Monto (£)', ZC: { 'United Kingdom': 'Reino Unido', International: 'Internacional (resto de países)' }, restUk: 'Resto del país', restIntl: 'Resto de destinos', zCheck: 'Revisar', zBadCountry: 'El país no es válido: elige Reino Unido o Internacional.', zNoRate: 'Falta el monto: para activar la zona tiene que ser mayor que £0.', zBadRate: 'El monto no es válido. Escríbelo como 4.50.', zGeneral: (z) => `Ya hay una tarifa general activa para este país: «${z}». Escribe las ciudades de esta zona o desactiva la otra.`, zDup: (c, z) => `«${c}» ya está en otra zona activa de este país: «${z}».`, shipRuleT: 'Se cobra una vez por pedido, según la ciudad de entrega', enableZone: 'Activar zona de envío', zoneRule: 'Con £0 no hay envío gratuito: sin un monto, los pedidos a esa zona no se pueden pagar.', zoneNeed: 'Escribe el nombre de la zona.',
    termsT: 'Términos y condiciones', termsP: 'Términos que se presentan en la pantalla de pago del editor.', inPrep: 'En preparación', termsVer: 'Versión de los términos', termsVerH: 'Actualizar tras cambios aprobados.', termsUrl: 'URL del documento de términos', openDoc: 'Abrir documento', privT: 'Política de privacidad', privUrl: 'URL de la política de privacidad',
    admAccess: 'Acceso de administradoras', admAccessP: 'Protege el espacio de administración.', req2fa: 'Exigir verificación en dos pasos (2FA)', curOn: 'Activada actualmente', curOff: 'Desactivada actualmente',
    retT: 'Conservación de datos', retP: 'Cuánto tiempo se conservan los registros antes de poder limpiarlos.', retAb: 'Registros abandonados (días)', retCa: 'Cancelados (días)', retEq: 'Consultas (días)', retAd: 'Dirección tras la entrega (días)', retEqNone: 'Consultas: sin plazo de conservación configurado.',
    cleanT: 'Limpieza manual', cleanP: 'Revisa los registros elegibles antes de borrar.', runClean: 'Ejecutar limpieza…', cleanRevT: 'Revisar la limpieza de datos', cleanRevP: 'Comprueba los registros elegibles antes de borrar nada.', permanent: 'El borrado es permanente.', permanentP: 'Revisa los registros afectados antes de confirmar.',
    clAb: 'Registros abandonados', clCa: 'Registros cancelados', clEq: 'Consultas', clAd: 'Direcciones de envío', notCalc: 'Sin calcular', notConfRet: 'Sin plazo configurado', runPrev: 'Calcular vista previa', confClean: 'Confirmar limpieza',
    brandCol: 'Colores de marca', brandColP: 'Controles visuales en lugar de JSON.', BC: { black: 'Negro', orange: 'Naranja', darkGrey: 'Gris oscuro', lightGrey: 'Gris claro' }, mobDisp: 'Visualización móvil', mobDispP: 'Mantiene la escala mínima actual en móvil.', minScale: 'Escala mínima', pctMin: (n) => `${n}% de escala mínima`, limitsKept: 'Los límites aprobados de las distribuciones de las tarjetas no cambian.',
    pubConf: 'Configuración de publicación', pubConfP: 'Repositorio actual y URL pública de las tarjetas.', restricted: 'Restringido', cardsBase: 'URL base de las tarjetas', cardsRepo: 'Repositorio de tarjetas', branch: 'Rama', pagesHost: 'Servidor de las páginas',
    tokT: 'Cambios en los valores de diseño', tokP: 'Se usan los valores por defecto salvo que se definan cambios.', tokDef: 'Valores por defecto en uso', tokOv: 'Cambios configurados', tokNone: 'Sin cambios (null).', tokSome: 'Se combinan con app/shared/design-tokens.json.', tokEdit: 'Editar cambios (JSON)', tokRule: 'Vacío = sin cambios (null). Revisa el alcance de cada cambio antes de guardar.', badJson: 'El JSON no es válido.',
    fxT: 'Monedas y cambio', fxP: 'Los precios se escriben siempre en libras. Quien usa la web en español puede verlos y pagarlos en otra moneda, según la zona horaria de su dispositivo. En inglés siempre se usan libras.',
    fxOn: (c) => `Usar ${c}`, fxRate: (c) => `1 GBP = ___ ${c}`, fxAt: (d) => `Último cambio: ${d}`, fxNone: 'Sin cambio: se muestra y se cobra en libras.', fxOff: 'Desactivada: se muestra y se cobra en libras.', fxCopH: 'Escríbelo sin separador de miles.',
    fxRuleT: 'Moneda de cada caso (web en español)', fxUk: 'Reino Unido', fxCo: 'Colombia', fxOther: 'Otros países', fxEx: 'Ejemplo: £10 serían', fxCur: { GBP: 'Libras (GBP)', USD: 'Dólares (USD)', COP: 'Pesos colombianos (COP)' },
    fxBad: (c) => `El cambio de ${c} debe ser un número mayor que cero.`, fxThou: 'Escribe el cambio de COP sin separador de miles: por ejemplo 1234 o 1234.5, no 1.234.', fxEmpty: (c) => `El cambio de ${c} no puede quedar vacío. Si no quieres usar esa moneda, desactívala.`,
    baseCur: 'Moneda base. Todos los precios se escriben en libras.', gbpEq: 'Equivalente en libras', fxUsed: 'Cambio aplicado',
    drFeeH: 'Complemento opcional en la pantalla de pago (fase 4). Sin tarifa no se puede añadir. Incluido en Tarjeta digital + soporte de diseño.',
    BR: { t: 'Brief de diseño (soporte de diseño)', p: 'Guardado con el pedido junto a la última configuración de la tarjeta. El cliente revisa la propuesta antes de publicar.', mode: 'Ayuda solicitada', scratch: 'Diseñar desde cero', refine: 'Mejorar el diseño actual', biz: 'Negocio y contenido', brand: 'Marca y diseño', links: 'Botones y enlaces', review: 'Revisión e instrucciones', files: 'Archivos de marca', none: '—', klicks: 'Que elija Klicks', pending: 'Enlace pendiente', hidden: 'Oculta', pub: 'Contactos públicos', saved: 'Guardado' },
    orders: 'Pedidos', customers: 'Clientes', products: 'Productos', settings: 'Configuración', audit: 'Registro', logout: 'Cerrar sesión', search: 'Buscar…', all: 'Todos',
    client: 'Cliente', company: 'Empresa', date: 'Fecha', status: 'Estado', amount: 'Importe', domain: 'Dominio', klicksSub: 'Subdominio Klicks', custom: 'Propio',
    S: { pending_payment: 'Pago pendiente', new_paid: 'Nuevo y pagado', awaiting_design_review: 'Revisión de diseño pendiente', in_review: 'En revisión', awaiting_changes: 'Esperando ajustes', published: 'Publicado', cancelled: 'Cancelado' },
    SH: { not_required: 'Sin envío', pending: 'Pendiente de preparar', nfc_programmed: 'NFC programado', shipped: 'Enviado', delivered: 'Entregado' },
    CH: { pending_payment: 'Pago pendiente', pending_review: 'Por revisar', approved: 'Aprobado', published: 'Publicado', rejected: 'Rechazado' },
    edit: 'Abrir en el editor de diseño', publish: 'Publicar', republish: 'Volver a publicar', cancelOrder: 'Cancelar pedido', save: 'Guardar', saved: 'Guardado',
    data: 'Datos', notesClient: 'Notas del cliente', notesAdmin: 'Notas internas', images: 'Imágenes', payment: 'Pago', physical: 'Productos físicos', shipping: 'Envío',
    nfcGift: 'Tarjetas NFC de regalo', none: 'No las quiere', address: 'Dirección', tracking: 'Nº de seguimiento', markShipped: 'Marcar enviado y avisar',
    dns: 'DNS del dominio propio', checkDomain: 'Comprobar dominio', changes: 'Solicitudes de cambio', noChanges: 'Sin cambios', publishChange: 'Publicar este cambio', reject: 'Rechazar', view: 'Ver',
    enquiries: 'Consultas', ref: 'Referencia', type: 'Tipo', files: 'Archivos', draft: 'Borrador de tarjeta', T: { branding: 'Branding', custom: 'Solución a medida', solution: 'Solución digital a medida (solución digital a medida)' },
    EQ: { Received: 'Recibida', 'Under review': 'En revisión', 'Awaiting information': 'Esperando información', 'Proposal sent': 'Propuesta enviada', 'Unable to proceed': 'No es posible realizarla', Closed: 'Cerrada' },
    openV2: 'Abrir el editor V2 como administrador', keyCopied: 'Clave de administración copiada: pégala en «Clave de administración», en la pantalla de Pago. Caduca en una hora.',
    slugWarn: (a, b) => `¡Atención! Vas a cambiar la dirección de «${a}» a «${b}». El cliente ya tiene la dirección anterior: su QR, sus etiquetas NFC y los productos grabados con ella dejarán de funcionar. ¿Cambiarla de todos modos?`,
    noProduce: 'No producir: el pago todavía no está confirmado.', produce: 'Pago confirmado: se puede producir.', front: 'Frontal', back: 'Reverso', logo: 'Logo para grabar', size: 'Tamaño del logo', position: 'Posición', texts: 'Textos', qrAddr: 'Dirección del QR', design: 'Versión del diseño', qrOld: 'El QR aprobado apunta a otra dirección. No producir sin una nueva aprobación.', code: 'Código', colours: 'Colores a la venta',
    v2Note: 'V2: aquí cambias el precio, si está a la venta y los colores. La foto y los textos del catálogo están en app/v2/.', supportPrice: 'V2 · Precio de Tarjeta digital + soporte de diseño (£)', planTerms: 'V2 · Condiciones de cada plan (JSON: {"digital":{"en":"…","es":"…"},"support":null})',
    slug: 'Carpeta (slug)', url: 'URL publicada', terms: 'Términos aceptados', token: 'Enlace de edición', revoke: 'Revocar enlace', unpublish: 'Despublicar',
    confirmCancel: '¿Cancelar este pedido? (el reembolso se hace desde Stripe)', confirmPublish: '¿Publicar ahora? Se enviará el correo al cliente.',
    history: 'Historial', export: 'Exportar sus datos (ZIP)', exporting: 'Preparando archivos…', expFail: (n) => `No se pudieron descargar ${n} archivos. No se ha guardado la exportación: inténtalo de nuevo.`, erase: 'Borrar todos sus datos',
    ER: { t: 'Borrar todos los datos de este cliente', p: 'Se borrará todo lo que haya con este correo exacto:', perm: 'Definitivo.', permP: 'Se despublican sus tarjetas y no se puede deshacer.', type: 'Para confirmar, escribe el correo del cliente', go: 'Borrar definitivamente', load: 'Contando registros…', done: 'Datos borrados', keep: (n) => (n ? `De ${n === 1 ? 'su pedido pagado' : `sus ${n} pedidos pagados`} se conserva solo la referencia, la fecha, la moneda, el importe y su equivalente en libras.` : 'No tiene pedidos pagados: no se conserva nada.'),
      mixed: 'No se puede borrar: hay pedidos que unen este correo con otro cliente. Hay que revisarlos a mano para no borrar datos de otra persona.', counts_changed: 'Los datos han cambiado desde el recuento. Revisa los números nuevos.', payment_in_progress: 'Este cliente acaba de pagar un pedido. Espera a que aparezca como pagado y vuelve a intentarlo.',
      N: { customer: 'Ficha de cliente', account: 'Cuenta', sessions: 'Sesiones', links: 'Enlaces de acceso', drafts: 'Borradores', support: 'Solicitudes de soporte', enquiries: 'Consultas', orders: 'Pedidos', changes: 'Solicitudes de cambio', reservations: 'Direcciones reservadas', files: 'Archivos', audit: 'Entradas del registro que se anonimizan' } }, custData: 'Ficha y datos del cliente',
    addProduct: 'Añadir producto', name: 'Nombre', desc: 'Descripción', price: 'Precio (£)', photo: 'Foto', active: 'Activo', nfc: 'Lleva NFC', order: 'Orden',
    general: 'General', ship: 'Envíos', brand: 'Marca y sistema de diseño', security: 'Seguridad', zones: 'Zonas de envío', addZone: 'Añadir zona', country: 'País', zone: 'Zona', carrier: 'Transportista', rate: 'Tarifa (£)', cities: 'Ciudades (separadas por coma)',
    mfa: 'Exigir 2FA (app de autenticación) a las administradoras', enrollMfa: 'Configurar mi 2FA', retention: 'Plazos de borrado (días)', purge: 'Ejecutar limpieza ahora',
    when: 'Cuándo', who: 'Quién', action: 'Acción', what: 'Qué', login: 'Entrar', email: 'Correo electrónico', password: 'Contraseña', code: 'Código de 6 dígitos', verify: 'Verificar',
    noBackend: 'Falta configurar SUPABASE_URL y SUPABASE_ANON_KEY en app/shared/config.js', notAdmin: 'Esta cuenta no es administradora.',
    scanQr: 'Escanea este QR con tu app de autenticación y escribe el código.',
    panelT: 'PANEL DE ADMINISTRACIÓN', panelW: 'Espacio de administración', panelN: 'Administración', PLN: { digital: 'Tarjeta digital', support: 'Tarjeta digital + soporte de diseño' }, prevT: 'Vista previa', gbpT: 'GBP - Libra esterlina', ghT: 'Propietario en GitHub', sysT: 'sistema', drFeeT: 'Revisión profesional de diseño', hostT: 'Servidor',
  },
  en: {
    panelT: 'ADMIN PANEL', panelW: 'Admin workspace', panelN: 'Admin', PLN: { digital: 'Digital Card', support: 'Digital Card + Design Support' }, prevT: 'Preview', gbpT: 'GBP - British Pound', ghT: 'GitHub owner', sysT: 'system', drFeeT: 'Professional Design Review', hostT: 'Host',
    orderCol: 'Order', orderN: (r) => `Order ${r}`, placed: (d) => `Placed ${d}`, custOrder: 'Customer & order', business: 'Business', payFul: 'Payment & fulfilment', total: 'Total', paid: 'Paid', payPend: 'Pending', cardPub: 'Card publication', published: 'Published', notPublished: 'Not published', notApplicable: 'Not applicable',
    digCard: 'Digital card', digCardP: 'Access the authorised edit and preview workflow.', domSlug: 'Domain / slug', pendingW: 'Pending', ordStatus: 'Order status', ordStatusP: 'Update the operational state and keep a recorded history.', noHist: 'No changes recorded yet.', cardPrev: 'Card preview', backOrders: 'Back to orders',
    confStatus: (a, b) => `Change the order status from “${a}” to “${b}”?`, ordersP: 'Track digital card orders, payment and publication status.', allOrders: 'All orders', orderList: 'Order list', searchOrder: 'Search customer or order…', allStatuses: 'All statuses', lastDays: (n) => `Last ${n} days`, allDates: 'All dates',
    custBiz: 'Customer / business', noOrders: 'No orders match these filters.', showing: (n, all) => `Showing ${n} of ${all} orders`, prev: 'Previous', next: 'Next',
    enqP: 'Track service requests and quotations in one place.', EQT: { new: 'New', progress: 'In progress', quote: 'Quote sent', closed: 'Closed' }, enqList: 'Enquiry list', searchEnq: 'Search business, email or reference…', allTypes: 'All types', noEnq: 'No enquiries match these filters.', showingE: (n, all) => `Showing ${n} of ${all} enquiries`,
    enqN: (r) => `Enquiry ${r}`, contactD: 'Contact details', contact: 'Contact', langL: 'Language', reqD: 'Request details', service: 'Service', intNotes: 'Internal notes', intNotesP: 'Visible to administrators only. Never sent to the customer.', notePh: 'Add a note for the Klicks team…', saveNote: 'Save note',
    statusQuote: 'Status & quotation', enqStatus: 'Enquiry status', prepQuote: 'Prepare quote', quoteNote: 'Prepare quote opens an email to the customer; nothing is sent until you send it yourself.', backEnq: 'Back to enquiries',
    custP: 'Manage customer accounts, digital cards and requests.', activeAcc: 'Active accounts', draftCards: 'Draft cards', changeReq: 'Change requests', custList: 'Customer list', searchCust: 'Search name, business or email…', faA: 'All account states', fcA: 'All card states', fpA: 'All plans',
    cardsN: 'Cards', changesN: 'Changes', joined: 'Joined', showingC: (n, all) => `Showing ${n} of ${all} customers`, custN: (id) => `Customer ${id}`, accInfo: 'Account information', cardSt: 'Card status', viewOrder: 'View order', ordBill: 'Orders & billing', viewOrders: 'View orders', openReq: 'Open requests', remaining: (n) => `${n} remaining`, viewReq: 'View requests', backCust: 'Back to customers',
    prodP: 'Manage physical accessories, prices, availability and display order.', curCat: 'Current catalogue', current: 'Current', v2p: 'V2 products', legacyP: 'Legacy products', prodCat: 'Product catalogue', searchProd: 'Search name or SKU…', catalogue: 'Catalogue', allProd: 'All products', inactive: 'Inactive', product: 'Product', yes: 'Yes', no: 'No',
    noProd: 'No products match these filters.', prodNote: 'Inactive products are not shown to customers. Past orders keep their own copy of name and price.', nOfP: (n, all, tot) => `${n} of ${all} products · ${tot} in the catalogue`,
    editProd: 'Edit product', prodDet: 'Product details', nameEn: 'Name (EN)', nameEs: 'Name (ES)', prodPhoto: 'Product photo', photoOrig: 'Approved original image', photoNone: 'No photo yet', photoRule: 'Use the approved original product image.', photoV2: 'V2 photos are part of the approved catalogue (app/accessories) and are changed there.', changePhoto: 'Change photo',
    descs: 'Descriptions', descEn: 'Description (EN)', descEs: 'Description (ES)', availPrice: 'Availability & pricing', dispOrder: 'Display order', nfcOn: 'NFC enabled', priceRule: 'Prices are the configured values; changing them is a commercial decision.', prodNeed: 'Both names and a valid price are required.', backProd: 'Back to products',
    auditP: 'Review administrative activity and changes.', actHist: 'Activity history', actHistP: 'Search and filter recorded actions.', searchAudit: 'Search action or reference…', allUsers: 'All users', allActions: 'All actions', dateTime: 'Date & time', actor: 'Actor', entity: 'Entity', reference: 'Reference',
    noEvents: 'No events match these filters.', readOnly: 'Read-only history. Passwords and unnecessary personal data are never recorded.', showingA: (n, all) => `Showing ${n} of ${all} events`, noDetails: 'No further details.',
    ACT: { view_customer_dashboard: 'Customer dashboard viewed', admin_edit_customer_card: 'Customer card edited', admin_edit_customer_account: 'Customer account edited', status: 'Enquiry updated', notes: 'Enquiry note saved', purge: 'Data cleanup', ship: 'Order shipped', export: 'Customer data exported', erase_customer: 'Customer data erased', enquiry_status: 'Enquiry updated' },
    ACTE: (e, v) => `${e} ${v}`, ACTV: { insert: 'created', update: 'updated', delete: 'deleted' },
    ENT: { orders: 'Order', customers: 'Customer', customer: 'Customer', products: 'Product', enquiries: 'Enquiry', settings: 'Setting', shipping_zones: 'Shipping zone', changes: 'Change request', admins: 'Administrator', system: 'System' },
    soT: 'Sign out?', soP: 'Are you sure you want to sign out of the Klicks Admin Dashboard?',
    siT: 'Sign in', siP: 'Use the same sign-in as the Klicks dashboard. Enter your email and open the access link we send you.', siGo: 'Continue to sign in', siPwd: 'Sign in with a password instead',
    demoT: 'TEST VERSION', demoP: 'Private · fictitious data · nothing is saved. Remove this access before publishing.', demoNA: 'Not available in the test version.',
    account: 'Account', cards: 'Digital card', plan: 'Plan', faL: 'Account', fcL: 'Card', fpL: 'Plan', noMatch: 'No customers match these filters.', nOf: (n, all) => `${n} of ${all}`, free: 'Free',
    ACC: { verified: 'Verified', unverified: 'Not verified', none: 'No account' }, CARD: { published: 'Published', preparing: 'Preparing', inactive: 'Inactive', none: 'No card' },
    viewAs: 'View Customer Dashboard', viewAsP: 'Opens this customer\'s dashboard in admin mode. Every view and correction is recorded in the audit log with your name and the time.',
    cancel: 'Cancel', close: 'Close', saveCh: 'Save changes', edit2: 'Edit', notConf: 'Not configured', notSet: 'Not set', enabled: 'Enabled', disabled: 'Disabled',
    TAB: { general: 'General', plans: 'Plans & Pricing', shipping: 'Shipping', legal: 'Legal', security: 'Security', brand: 'Brand', advanced: 'Advanced' },
    TT: { general: ['General settings', 'Manage contact details and the default preferences for Klicks.'], plans: ['Plans & pricing', 'Manage purchase options, included products and later changes.'], shipping: ['Shipping', 'Configure shipping zones, rates and delivery estimates for physical products.'], legal: ['Legal', 'Manage the terms, privacy policy and acceptance version.'], security: ['Security', 'Manage administrator access and data retention policies.'], brand: ['Brand & design system', 'Manage global brand tokens within the approved design system.'], advanced: ['Advanced', 'Technical configuration for authorised administrators only.'] },
    bizContact: 'Business contact', bizContactP: 'Contact details displayed to customers.', contactEmail: 'Contact email', regional: 'Regional preferences', regionalP: 'Default currency for your store.', currency: 'Currency', uiLang: 'Interface language',
    configured: 'Configured', pending: 'Pending', priceGbp: 'Price (GBP)', planCond: 'Plan conditions', editEnEs: 'Edit EN / ES', condSet: 'Conditions: EN and ES configured', condNone: 'Conditions: not configured',
    nfcIncl: 'Included NFC cards', qtyIncl: 'Quantity included', availCol: 'Available colours', COL: { white: 'White', black: 'Black' }, afterBuy: 'Changes after purchase', freeMonths: 'Free period (months)', freeCh: 'Free changes', extraCh: 'Extra change (£)',
    editCondT: 'Edit plan conditions', editCondP: 'Configure the terms shown for this plan.', condRule: 'Both languages are required. Leave both empty to keep the conditions not configured.', condBoth: 'Write the conditions in English and Spanish, or leave both empty.',
    shipPref: 'Shipping preferences', defCountry: 'Default country', shipOnly: 'Rates apply to physical accessories only.', zonesP: 'Manage availability, carrier, rates and delivery estimates.', coverage: 'Coverage', delivery: 'Delivery', nZones: (n) => `${n} zone${n === 1 ? '' : 's'}`, winPend: 'Delivery windows pending configuration',
    editZoneT: 'Edit shipping zone', editZoneP: 'Review delivery settings before saving.', zoneName: 'Zone name', carrierSvc: 'Carrier / service', estDelivery: 'Estimated delivery', citiesCov: 'Cities (comma separated)', citiesT: 'Cities', citiesH: 'Leave this empty to make it the general rate of the country, charged for cities that are not in any list. Only one can be active per country.', zAmount: 'Amount (£)', ZC: { 'United Kingdom': 'United Kingdom', International: 'International (all other countries)' }, restUk: 'Rest of the country', restIntl: 'All other destinations', zCheck: 'Check', zBadCountry: 'The country is not valid: choose United Kingdom or International.', zNoRate: 'The amount is missing: it must be more than £0 to enable the zone.', zBadRate: 'The amount is not valid. Write it as 4.50.', zGeneral: (z) => `This country already has an active general rate: “${z}”. Add the cities of this zone or disable the other one.`, zDup: (c, z) => `“${c}” is already in another active zone of this country: “${z}”.`, shipRuleT: 'Charged once per order, by delivery city', enableZone: 'Enable shipping zone', zoneRule: '£0 does not mean free delivery: without an amount, orders to that zone cannot be paid.', zoneNeed: 'Write the zone name.',
    termsT: 'Terms & conditions', termsP: 'Manage terms presented during the Builder checkout.', inPrep: 'In preparation', termsVer: 'Terms version', termsVerH: 'Update after approved changes.', termsUrl: 'Terms document URL', openDoc: 'Open document', privT: 'Privacy policy', privUrl: 'Privacy policy URL',
    admAccess: 'Administrator access', admAccessP: 'Protect the admin workspace.', req2fa: 'Require two-factor authentication (2FA)', curOn: 'Currently enabled', curOff: 'Currently disabled',
    retT: 'Data retention', retP: 'Choose how long records are kept before eligible cleanup.', retAb: 'Abandoned records (days)', retCa: 'Cancelled (days)', retEq: 'Enquiries (days)', retAd: 'Address after delivery (days)', retEqNone: 'Enquiries: no retention period configured.',
    cleanT: 'Manual cleanup', cleanP: 'Review eligible records before deletion.', runClean: 'Run cleanup…', cleanRevT: 'Review data cleanup', cleanRevP: 'Check eligible records before deleting anything.', permanent: 'Deletion is permanent.', permanentP: 'Review the affected records before confirming.',
    clAb: 'Abandoned records', clCa: 'Cancelled records', clEq: 'Enquiries', clAd: 'Delivery addresses', notCalc: 'Not calculated', notConfRet: 'No period configured', runPrev: 'Run preview', confClean: 'Confirm cleanup',
    brandCol: 'Brand colours', brandColP: 'Visual colour controls replace raw JSON.', BC: { black: 'Black', orange: 'Orange', darkGrey: 'Dark grey', lightGrey: 'Light grey' }, mobDisp: 'Mobile display', mobDispP: 'Keep the existing mobile minimum scale.', minScale: 'Minimum scale', pctMin: (n) => `${n}% minimum scale`, limitsKept: 'Approved card-layout limits remain unchanged.',
    pubConf: 'Publishing configuration', pubConfP: 'Existing repository and public card URL settings.', restricted: 'Restricted', cardsBase: 'Cards base URL', cardsRepo: 'Cards repository', branch: 'Branch', pagesHost: 'Pages host',
    tokT: 'Design token overrides', tokP: 'Use default system tokens unless explicitly overridden.', tokDef: 'Default tokens in use', tokOv: 'Overrides configured', tokNone: 'No overrides configured (null).', tokSome: 'Merged over app/shared/design-tokens.json.', tokEdit: 'Edit JSON overrides', tokRule: 'Empty = no overrides (null). Review the scope of each change before saving.', badJson: 'The JSON is not valid.',
    fxT: 'Currencies and exchange rates', fxP: 'Prices are always entered in pounds. Customers using the site in Spanish can see and pay them in another currency, depending on the time zone of their device. In English it is always pounds.',
    fxOn: (c) => `Use ${c}`, fxRate: (c) => `1 GBP = ___ ${c}`, fxAt: (d) => `Last change: ${d}`, fxNone: 'No rate: shown and charged in pounds.', fxOff: 'Switched off: shown and charged in pounds.', fxCopH: 'Write it without a thousands separator.',
    fxRuleT: 'Currency of each case (site in Spanish)', fxUk: 'United Kingdom', fxCo: 'Colombia', fxOther: 'Other countries', fxEx: 'Example: £10 would be', fxCur: { GBP: 'Pounds (GBP)', USD: 'Dollars (USD)', COP: 'Colombian pesos (COP)' },
    fxBad: (c) => `The ${c} rate must be a number greater than zero.`, fxThou: 'Write the COP rate without a thousands separator: for example 1234 or 1234.5, not 1,234.', fxEmpty: (c) => `The ${c} rate cannot be left empty. To stop using that currency, switch it off.`,
    baseCur: 'Base currency. All prices are entered in pounds.', gbpEq: 'Equivalent in pounds', fxUsed: 'Exchange rate used',
    drFeeH: 'Paid checkout add-on (phase 4). Without a fee it cannot be added. Included with Digital Card + Design Support.',
    BR: { t: 'Design brief (Design Support)', p: 'Saved with the order together with the latest card configuration. The customer reviews the proposal before publishing.', mode: 'Help requested', scratch: 'Design from scratch', refine: 'Refine existing design', biz: 'Business & Content', brand: 'Brand & Design', links: 'Buttons & Links', review: 'Review & Instructions', files: 'Brand files', none: '—', klicks: 'Let Klicks choose', pending: 'Link pending', hidden: 'Hidden', pub: 'Public contacts', saved: 'Saved' },
    orders: 'Orders', customers: 'Customers', products: 'Products', settings: 'Settings', audit: 'Audit log', logout: 'Sign out', search: 'Search…', all: 'All',
    client: 'Client', company: 'Company', date: 'Date', status: 'Status', amount: 'Amount', domain: 'Domain', klicksSub: 'Klicks subdomain', custom: 'Own',
    S: { pending_payment: 'Payment pending', new_paid: 'New & paid', awaiting_design_review: 'Pending Design Review', in_review: 'In review', awaiting_changes: 'Waiting for client', published: 'Published', cancelled: 'Cancelled' },
    SH: { not_required: 'No shipping', pending: 'To prepare', nfc_programmed: 'NFC programmed', shipped: 'Shipped', delivered: 'Delivered' },
    CH: { pending_payment: 'Payment pending', pending_review: 'To review', approved: 'Approved', published: 'Published', rejected: 'Rejected' },
    edit: 'Edit in builder', publish: 'Publish', republish: 'Publish again', cancelOrder: 'Cancel order', save: 'Save', saved: 'Saved',
    data: 'Details', notesClient: 'Client notes', notesAdmin: 'Internal notes', images: 'Images', payment: 'Payment', physical: 'Physical products', shipping: 'Shipping',
    nfcGift: 'Free NFC cards', none: 'Not wanted', address: 'Address', tracking: 'Tracking number', markShipped: 'Mark shipped & notify',
    dns: 'Custom domain DNS', checkDomain: 'Check domain', changes: 'Change requests', noChanges: 'No changes', publishChange: 'Publish this change', reject: 'Reject', view: 'View',
    enquiries: 'Enquiries', ref: 'Reference', type: 'Type', files: 'Files', draft: 'Card draft', T: { branding: 'Branding', custom: 'Custom solution', solution: 'Custom Digital Solution' },
    EQ: null, openV2: 'Open builder V2 as admin', keyCopied: 'Admin key copied: paste it in “Admin key” on the Checkout screen. It expires in one hour.',
    slugWarn: (a, b) => `Careful! You are changing the address from “${a}” to “${b}”. The client already has the previous one: its QR code, NFC tags and engraved products will stop working. Change it anyway?`,
    noProduce: 'Do not produce: the payment is not confirmed yet.', produce: 'Payment confirmed: ready to produce.', front: 'Front', back: 'Back', logo: 'Logo to engrave', size: 'Logo size', position: 'Position', texts: 'Texts', qrAddr: 'QR address', design: 'Design version', qrOld: 'The approved QR code points to another address. Do not produce without a new approval.', code: 'Code', colours: 'Colours on sale',
    v2Note: 'V2: change the price, whether it is on sale and the colours here. Catalogue photos and texts are in app/v2/.', supportPrice: 'V2 · Price of Digital Card + Design Support (£)', planTerms: 'V2 · Terms of each plan (JSON: {"digital":{"en":"…","es":"…"},"support":null})',
    slug: 'Folder (slug)', url: 'Published URL', terms: 'Terms accepted', token: 'Edit link', revoke: 'Revoke link', unpublish: 'Unpublish',
    confirmCancel: 'Cancel this order? (refunds are made in Stripe)', confirmPublish: 'Publish now? The client will be emailed.',
    history: 'History', export: 'Export their data (ZIP)', exporting: 'Preparing files…', expFail: (n) => `${n} files could not be downloaded. The export was not saved: please try again.`, erase: 'Erase all their data',
    ER: { t: 'Erase all the data of this customer', p: 'Everything held under this exact email will be deleted:', perm: 'Permanent.', permP: 'Their cards are unpublished and this cannot be undone.', type: 'To confirm, type the customer’s email', go: 'Erase permanently', load: 'Counting records…', done: 'Data erased', keep: (n) => (n ? `Of ${n === 1 ? 'their paid order' : `their ${n} paid orders`}, only the reference, date, currency, amount and its value in pounds are kept.` : 'There are no paid orders: nothing is kept.'),
      mixed: 'Cannot be erased: some orders join this email with a different customer. They must be reviewed by hand so nobody else’s data is deleted.', counts_changed: 'The data has changed since it was counted. Check the new numbers.', payment_in_progress: 'This customer has just paid for an order. Wait until it shows as paid and try again.',
      N: { customer: 'Customer record', account: 'Account', sessions: 'Sessions', links: 'Access links', drafts: 'Drafts', support: 'Support requests', enquiries: 'Enquiries', orders: 'Orders', changes: 'Change requests', reservations: 'Reserved addresses', files: 'Files', audit: 'Activity log entries made anonymous' } }, custData: 'Customer record and data',
    addProduct: 'Add product', name: 'Name', desc: 'Description', price: 'Price (£)', photo: 'Photo', active: 'Active', nfc: 'Has NFC', order: 'Order',
    general: 'General', ship: 'Shipping', brand: 'Brand & Design System', security: 'Security', zones: 'Shipping zones', addZone: 'Add zone', country: 'Country', zone: 'Zone', carrier: 'Carrier', rate: 'Rate (£)', cities: 'Cities (comma separated)',
    mfa: 'Require 2FA (authenticator app) for admins', enrollMfa: 'Set up my 2FA', retention: 'Deletion periods (days)', purge: 'Run clean-up now',
    when: 'When', who: 'Who', action: 'Action', what: 'What', login: 'Log in', email: 'Email', password: 'Password', code: '6-digit code', verify: 'Verify',
    noBackend: 'Set SUPABASE_URL and SUPABASE_ANON_KEY in app/shared/config.js', notAdmin: 'This account is not an admin.',
    scanQr: 'Scan this QR with your authenticator app and enter the code.' },
};
/* Labels of the enquiry and design brief fields (stored with technical names or shown only in English before). Unknown names stay as they are. */
const FL = {
  es: { business: 'Negocio', name: 'Nombre de contacto', solutionType: 'Tipo de solución', description: 'Qué debe hacer', existingPlatform: 'Usa un sistema o plataforma', platform: 'Sistema o plataforma', links: 'Enlaces o ejemplos', additional: 'Requisitos adicionales', plan: 'Plan elegido',
    need: 'Qué necesita', needs: 'Qué necesita', about: 'Sobre el negocio', style: 'Estilo preferido', colours: 'Colores preferidos', info: 'Información adicional', buttonLabel: 'Nombre del botón', onClick: 'Al pulsar el botón', goal: 'Objetivo', current: 'Solución actual', link: 'Enlace de referencia', timeframe: 'Plazo preferido', budget: 'Presupuesto estimado',
    'Name · role · business': 'Nombre · cargo · negocio', Tagline: 'Lema', Description: 'Descripción', Audience: 'Público', Goal: 'Objetivo', 'Card language': 'Idioma de la tarjeta', Location: 'Ubicación', Style: 'Estilo', Freedom: 'Libertad creativa', Colours: 'Colores', Typography: 'Tipografía', Header: 'Cabecera', 'Logo / photo / banner': 'Logo / foto / banner', Layout: 'Distribución', 'Buttons / icons': 'Botones / iconos', Reference: 'Referencia', 'Map link': 'Enlace del mapa', Buttons: 'Botones', Social: 'Redes', 'Social icons': 'Iconos de redes', 'Must include': 'Debe incluir', Avoid: 'Evitar', Instructions: 'Instrucciones' },
  en: { business: 'Business', name: 'Contact name', solutionType: 'Type of solution', description: 'What it should do', existingPlatform: 'Uses a system or platform', platform: 'System or platform', links: 'Relevant links or examples', additional: 'Additional requirements', plan: 'Selected plan',
    need: 'What do they need', about: 'About the business', style: 'Preferred style', colours: 'Preferred colours', info: 'Additional information', buttonLabel: 'Button name', onClick: 'When someone clicks', goal: 'Goal', current: 'Current solution', link: 'Reference link', timeframe: 'Preferred timeframe', budget: 'Estimated budget' } };
const fl = (k) => (Object.hasOwn(FL[lang] || {}, k) ? FL[lang][k] : k);
const t = () => A[lang];
const fmtDate = (d) => (d ? new Date(d).toLocaleString(lang === 'es' ? 'es-ES' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
const m = (p, cur = 'GBP') => money(p, cur, lang);
/** Orders keep the currency they were charged in; `gbpOf` is their equivalent in pence (older orders are in GBP), the only amount that may be added up */
const gbpOf = (o) => o.amount_total_gbp ?? ((o.currency || 'GBP') === 'GBP' ? o.amount_total : null);
const eqGbp = (o) => ((o.currency || 'GBP') === 'GBP' || gbpOf(o) == null ? '' : `<br><small class="muted">≈ ${m(gbpOf(o))}</small>`);
const st = (s, map = 'S') => `<span class="st ${esc(s)}">${esc(t()[map][s] || s)}</span>`;
let toastT;
const toast = (s, bad) => { const e = $('#toast'); e.textContent = s; e.style.background = bad ? '#b00020' : '#000'; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); };
const check = ({ error, data }) => { if (error) { toast(error.message, true); throw error; } return data; };

async function fn(name, body) {
  if (DEMO) { toast(t().demoNA); throw new Error('test version'); }
  const { data: { session } } = await sb.auth.getSession();
  const r = await fetch(functionsUrl(name), { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: PUBLIC.SUPABASE_ANON_KEY, Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { toast(d.error || r.statusText, true); throw new Error(d.error); }
  return d;
}

// ------------------------------------------------------------ auth (+ optional MFA)
async function boot() {

  if (!DEMO && !sb && PUBLIC.SUPABASE_URL) { const { createClient } = await import(SUPABASE_ESM); sb = createClient(PUBLIC.SUPABASE_URL, PUBLIC.SUPABASE_ANON_KEY); }
  if (!PUBLIC.SUPABASE_URL && !DEMO) { $('#app').innerHTML = `<div class="login"><h1>Klicks</h1><p class="err">${esc(t().noBackend)}</p></div>`; return; }
  T = await fetch('../shared/design-tokens.json').then((r) => r.json());
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return loginView();
  if (!(await mfaGate())) return;
  const { data: me } = await sb.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle();
  if (!me) { $('#app').innerHTML = `<div class="login"><p class="err">${esc(t().notAdmin)}</p><button class="btn" id="lo">${esc(t().logout)}</button></div>`; $('#lo').onclick = logout; return; }
  const { data: ov } = await sb.from('settings').select('value').eq('key', 'design_tokens').maybeSingle();
  if (ov?.value) T = deepMerge(T, ov.value);
  const next = new URLSearchParams(location.search).get('next');
  if (next && next.startsWith(location.origin)) { location.href = next; return; }
  window.onhashchange = route; route();
}
function deepMerge(a, b) { if (!b || typeof b !== 'object' || Array.isArray(b)) return b ?? a; const o = { ...a }; for (const k of Object.keys(b)) o[k] = deepMerge(a?.[k], b[k]); return o; }
// Unified sign-in (23 Dec 2026): the same screen as customers. An administrator's email receives a link that opens this panel
// already signed in; 2FA still applies. The password form stays available as a fallback.
function loginView() {
  const L = t();
  $('#app').innerHTML = `<div class="login"><div class="lg"><i></i>Klicks</div><h1>${esc(L.siT)}</h1><p class="muted">${esc(L.siP)}</p>
    <a class="btn p full" href="${SIGN_IN}">${esc(L.siGo)}</a>
    <details class="pwd" open><summary>${esc(L.siPwd)}</summary><form id="lf">
    <label class="f"><span>${esc(L.email)}</span><input type="email" id="em" autocomplete="username" required></label>
    <label class="f"><span>${esc(L.password)}</span><input type="password" id="pw" autocomplete="current-password" required></label>
    <button class="btn full">${esc(L.login)}</button><p class="err" id="le"></p></form></details></div>`;
  $('#lf').onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await sb.auth.signInWithPassword({ email: $('#em').value, password: $('#pw').value });
    if (error) $('#le').textContent = error.message; else boot();
  };
}
async function mfaGate(force = false) {
  const { data: req } = await sb.from('settings').select('value').eq('key', 'require_mfa').maybeSingle();
  if (!req?.value && !force) return true;
  const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal.currentLevel === 'aal2' && !force) return true;
  const { data: f } = await sb.auth.mfa.listFactors();
  let factor = f.totp.find((x) => x.status === 'verified'), qr = '';
  if (!factor) {
    const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Klicks admin ' + Date.now() });
    if (error) { toast(error.message, true); return false; }
    factor = data; qr = data.totp.qr_code;
  } else if (force) return toast('2FA ✓'), true;
  return new Promise((resolve) => {
    $('#app').innerHTML = `<form class="login" id="mf"><h1>2FA</h1>${qr ? `<p class="muted">${esc(t().scanQr)}</p><img src="${qr}" alt="QR" width="200">` : ''}
      <input id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="${esc(t().code)}" required><button class="btn p">${esc(t().verify)}</button><p class="err" id="me"></p></form>`;
    $('#mf').onsubmit = async (e) => {
      e.preventDefault();
      const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code: $('#code').value.trim() });
      if (error) $('#me').textContent = error.message; else { resolve(true); if (force) route(); }
    };
  });
}
async function logout() { await sb.auth.signOut(); location.href = location.pathname; }   // back to the common sign-in
function askLogout() {   // Operations UI 11: confirmation before closing the admin session
  const L = t(); modal(`<div class="mh"><div><h2>${esc(L.soT)}</h2><p class="muted">${esc(L.soP)}</p></div></div><div class="acts"><button class="btn" data-x>${esc(L.cancel)}</button><button class="btn p" id="soGo">${esc(L.logout)}</button></div>`, (d) => { $('#soGo', d).onclick = logout; });
}

// ------------------------------------------------------------ layout & routing
async function shell(active, content) {
  const { count } = await sb.from('orders').select('id', { count: 'exact', head: true }).in('status', ['new_paid', 'awaiting_design_review']);
  const { count: chc } = await sb.from('changes').select('id', { count: 'exact', head: true }).eq('status', 'pending_review');
  const { count: enq } = await sb.from('enquiries').select('id', { count: 'exact', head: true }).eq('status', 'Received');
  const { data: { user } } = await sb.auth.getUser();
  const nav = [['orders', t().orders, count], ['enquiries', t().enquiries, enq], ['customers', t().customers], ['products', t().products], ['settings', t().settings], ['audit', t().audit]];
  const title = (nav.find((n) => n[0] === active) || [])[1] || '';
  content = content.replace(/^\s*<h1>([^<]*)<\/h1>/, (m, x) => (x === esc(title) ? '' : m));   // the page header already shows it
  $('#app').innerHTML = `${DEMO ? `<div class="demo" role="status"><b>${esc(t().demoT)}</b> ${esc(t().demoP)}</div>` : ''}<div class="shell"><nav class="side" aria-label="${esc(t().panelN)}"><div class="logo"><i></i>Klicks</div><small class="sub">${esc(t().panelT)}</small>
    ${nav.map(([k, l, n]) => `<a href="#/${k}" class="${active === k ? 'on' : ''}" ${active === k ? 'aria-current="page"' : ''}>${esc(l)}${n ? `<span class="b">${n}</span>` : ''}${k === 'orders' && chc ? `<span class="b" title="${esc(t().changes)}">Δ${chc}</span>` : ''}</a>`).join('')}
    <div class="foot"><b>Klicks Admin</b><small>${esc(user?.email || '')}</small><div><button id="lng">${lang === 'es' ? 'EN' : 'ES'}</button><span>|</span><button id="lo">${esc(t().logout)}</button></div></div></nav>
    <div class="mainw"><header class="phd"><h1>${esc(title)}</h1><span class="muted">${esc(t().panelW)}</span></header><main id="main">${content}</main></div></div><div id="toast" class="toast"></div>`;
  $('#lo').onclick = askLogout;
  $('#lng').onclick = () => { lang = lang === 'es' ? 'en' : 'es'; localStorage.setItem('klicks-admin-lang', lang); route(); };
}
function route() {
  const [, view, id] = (location.hash || '#/orders').split('/');
  ({ orders: ordersView, order: () => orderView(id), enquiries: enquiriesView, enquiry: () => enquiryView(id), customers: customersView, customer: () => customerView(decodeURIComponent(id || '')), products: () => productsView(id), settings: () => settingsView(id), audit: auditView }[view] || ordersView)();
}

// ------------------------------------------------------------ Operations UI (23 Dec 2026): shared list tools
const fmtDay = (d) => (d ? new Date(d).toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const PAGE = 20;
const tiles = (items) => `<div class="tiles">${items.map(([l, n, s]) => `<div class="tile"><span>${esc(l)}</span><b>${n}</b>${s ? `<small>${esc(s)}</small>` : ''}</div>`).join('')}</div>`;
const pageHead = (title, sub) => `<h2 class="st2">${esc(title)}</h2><p class="muted sub2">${esc(sub)}</p>`;
const DATES = { '': null, d7: 7, d30: 30, d90: 90 }, dayN = (k) => DATES[k];   // string keys keep the order: All dates first
const inDays = (d, n) => !n || (Date.now() - new Date(d).getTime()) <= n * 864e5;
/* client-side filtering + pagination of a rendered table. rows: [{el, match(q)}]; each control re-runs it */
function listing(ctlIds, test, label) {
  let page = 0;
  const trs = $$('tr[data-row]');
  const run = (reset) => { if (reset) page = 0; const ok = trs.filter((r) => test(r)); const pages = Math.max(1, Math.ceil(ok.length / PAGE)); page = Math.min(page, pages - 1);
    trs.forEach((r) => { r.hidden = true; }); ok.slice(page * PAGE, page * PAGE + PAGE).forEach((r) => { r.hidden = false; });
    $('#lcount').textContent = label(Math.min(ok.length, PAGE * (page + 1)) - page * PAGE, ok.length); $('#lnone').hidden = !!ok.length;
    $('#prev').disabled = page === 0; $('#next').disabled = page >= pages - 1; };
  ctlIds.forEach((k) => { const e = $(k); if (e) { e.oninput = () => run(true); e.onchange = () => run(true); } });
  $('#prev').onclick = () => { page--; run(); }; $('#next').onclick = () => { page++; run(); };
  trs.forEach((r) => r.onclick = (e) => { if (!e.target.closest('a,button') || e.target.closest('[data-view]')) location.hash = r.dataset.row; });
  run(true);
}
const pager = (L, none) => `<p class="muted empty" id="lnone" hidden>${esc(none)}</p><div class="pgr"><span class="muted" id="lcount"></span><span><button class="btn" id="prev">${esc(L.prev)}</button><button class="btn" id="next">${esc(L.next)}</button></span></div>`;
const viewBtn = (L) => `<td class="vcol"><button class="btn sm" data-view>${esc(L.view)}</button></td>`;

// ------------------------------------------------------------ orders · list
async function ordersView() {
  const L = t();
  const all = check(await sb.from('orders').select('id, ref, builder_version, created_at, status, amount_total, currency, amount_total_gbp, domain_type, custom_domain, slug, customers(name, company, email)').order('created_at', { ascending: false }).limit(1000));
  const real = all.filter((o) => o.status !== 'pending_payment'), n = (s) => real.filter((o) => o.status === s).length;
  await shell('orders', `${pageHead(L.orders, L.ordersP)}${tiles([[L.allOrders, real.length], [L.S.in_review, n('in_review')], [L.S.awaiting_changes, n('awaiting_changes')], [L.S.published, n('published')]])}
   <div class="card"><h3>${esc(L.orderList)}</h3><div class="bar"><input id="q" type="search" placeholder="${esc(L.searchOrder)}">
    <select id="fs" aria-label="${esc(L.status)}"><option value="">${esc(L.allStatuses)}</option>${Object.entries(L.S).map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select>
    <select id="fd" aria-label="${esc(L.date)}">${Object.keys(DATES).map((k) => `<option value="${k}">${esc(k ? L.lastDays(DATES[k]) : L.allDates)}</option>`).join('')}</select></div>
   <div class="tw"><table><thead><tr><th>${esc(L.orderCol)}</th><th>${esc(L.custBiz)}</th><th>${esc(L.date)}</th><th>${esc(L.status)}</th><th>${esc(L.amount)}</th><th>${esc(L.domain)}</th><th></th></tr></thead><tbody>
   ${all.map((o) => `<tr class="click" data-row="#/order/${o.id}" data-st="${o.status}" data-d="${o.created_at}" data-s="${esc(JSON.stringify([o.customers, o.slug, o.custom_domain, o.ref]).toLowerCase())}">
     <td>${esc(o.ref || o.id.slice(0, 8))}${o.builder_version === 2 ? '' : '<br><small class="muted">V1</small>'}</td><td><b>${esc(o.customers?.name || '—')}</b>${o.customers?.company ? `<br><small class="muted">${esc(o.customers.company)}</small>` : ''}</td>
     <td>${fmtDay(o.created_at)}</td><td>${st(o.status)}</td><td>${m(o.amount_total, o.currency)}${eqGbp(o)}</td><td>${esc(o.domain_type === 'custom' ? o.custom_domain : o.slug || L.pendingW)}</td>${viewBtn(L)}</tr>`).join('')}</tbody></table></div>
   ${pager(L, L.noOrders)}</div>`);
  listing(['#q', '#fs', '#fd'], (r) => { const s = $('#fs').value; return r.dataset.s.includes($('#q').value.toLowerCase()) && (s ? r.dataset.st === s : r.dataset.st !== 'pending_payment') && inDays(r.dataset.d, DATES[$('#fd').value]); }, L.showing);
}


async function signed(path) { const { data } = await sb.storage.from('order-assets').createSignedUrl(path, 3600); return data?.signedUrl || ''; }
async function previewHTML(config) {
  const urls = {};
  for (const k of ['banner', 'avatar']) { const r = config?.[k]?.image; if (r?.startsWith('storage:')) urls[r] = await signed(r.slice(8)); }
  return { html: renderCard(config, T, { resolveImage: (r) => urls[r] || r, vcardHref: 'data:text/vcard,' + encodeURIComponent(renderVCard(config)) }), urls };
}

async function orderView(id) {
  const o = check(await sb.from('orders').select('*, customers(*), order_items(*), shipping_zones(*), changes(*)').eq('id', id).single());
  const v2 = o.builder_version === 2;
  const { html, urls } = v2 ? { html: o.card_html || '', urls: {} } : await previewHTML(o.config);
  const engraved = v2 ? await personalisedHTML(o) : '';
  const brief = v2 ? await briefHTML(o) : '';
  const L = t(), a = o.shipping_address || {};
  const G = (check(await sb.from('settings').select('value').eq('key', 'github').maybeSingle()) || {}).value || {};
  const pagesHost = G.pages_host || (G.owner ? `${G.owner.toLowerCase()}.github.io` : '<owner>.github.io');
  const changes = (o.changes || []).sort((x, y) => y.created_at.localeCompare(x.created_at));
  const builder = `../v1/?admin=${o.id}`;
  const hist = (check(await sb.from('audit_log').select('*').eq('entity', 'orders').eq('entity_id', o.id).order('created_at', { ascending: false }).limit(50)) || []).filter((x) => x.details && x.details.status);
  const kv = (pairs) => `<dl class="kv2">${pairs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const domain = o.domain_type === 'custom' ? o.custom_domain : o.slug;
  await shell('orders', `<div class="dhead"><div><h1 class="ttl">${esc(L.orderN(o.ref || o.id.slice(0, 8)))}</h1><p class="muted">${esc(L.placed(fmtDay(o.created_at)))}</p></div>${st(o.status)}</div>
  <div class="g2 ops">
   <div class="card"><h3>${esc(L.custOrder)}</h3>${kv([[L.client, `<a href="#/customer/${o.customer_id}">${esc(o.customers?.name || '—')}</a>`], [L.business, esc(o.customers?.company || '—')], [L.email, esc(o.contact_email)], [L.plan, esc(PLAN(o.config?.plan) || '—')]])}</div>
   <div class="card"><h3>${esc(L.payFul)}</h3>${kv([[L.total, m(o.amount_total, o.currency) + eqGbp(o)], [L.payment, esc(o.paid_at ? L.paid : L.payPend)], [L.cardPub, esc(o.published_url ? L.published : L.notPublished)], [L.shipping, esc(o.shipping_status === 'not_required' ? L.notApplicable : L.SH[o.shipping_status] || o.shipping_status)]])}</div>
   <div class="card"><h3>${esc(L.digCard)}</h3><p class="muted">${esc(L.digCardP)}</p>${kv([[L.domSlug, esc(domain || L.pendingW)]])}
     <div class="row" style="margin-top:12px"><button class="btn" id="viewAsO">${esc(L.viewAs)}</button>${v2 ? `<button class="btn" id="openV2">${esc(L.openV2)}</button>` : `<a class="btn" href="${builder}">${esc(L.edit)}</a>`}</div>
     <div class="row" style="margin-top:12px">${o.domain_type === 'klicks' ? `<label class="f" style="margin:0"><span>${esc(L.slug)}</span><input id="slug" value="${esc(o.slug || slugify(v2 ? o.customers?.company || o.customers?.name : o.config.business?.line1 || o.config.business?.company))}"></label>` : ''}
      <button class="btn p" id="publish" ${!o.paid_at || o.status === 'cancelled' ? 'disabled' : ''}>${esc(o.published_url ? L.republish : L.publish)}</button>
      ${o.published_url ? `<button class="btn" id="unpub">${esc(L.unpublish)}</button>` : ''}</div>
     ${o.published_url ? `<p class="muted">${esc(L.url)}: <a href="${esc(o.published_url)}" target="_blank" rel="noopener">${esc(o.published_url)}</a></p>` : ''}</div>
   <div class="card"><h3>${esc(L.ordStatus)}</h3><p class="muted">${esc(L.ordStatusP)}</p>
     <label class="f"><span>${esc(L.ordStatus)}</span><select id="status">${Object.entries(L.S).map(([k, l]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
     <div class="row" style="justify-content:space-between"><button class="btn d" id="cancel" ${o.status === 'cancelled' ? 'disabled' : ''}>${esc(L.cancelOrder)}</button><button class="btn p" id="saveStatus">${esc(L.saveCh)}</button></div>
     <h4 class="hh">${esc(L.history)}</h4>${hist.length ? hist.map((x) => `<div class="lr"><span>${esc(L.S[x.details.status.to] || x.details.status.to)}<small class="muted"> · ${esc(x.actor_email === 'system' ? t().sysT : x.actor_email || '')}</small></span><small class="muted">${fmtDate(x.created_at)}</small></div>`).join('') : `<p class="muted">${esc(L.noHist)}</p>`}</div>
  </div>
  <div class="grid"><div><div class="card"><h3>${esc(L.cardPrev)}</h3><iframe class="pv" ${v2 ? 'sandbox="allow-scripts"' : ''} srcdoc="${esc(html)}" title="${esc(t().prevT)}"></iframe></div></div><div>
   <div class="card"><h2>${esc(L.data)}</h2><dl class="kv">
    <dt>${esc(L.client)}</dt><dd><a href="#/customer/${o.customer_id}">${esc(o.customers?.name)}</a> · ${esc(o.customers?.company || '')}</dd>
    <dt>${esc(L.email)}</dt><dd>${esc(o.contact_email)}</dd><dt>Tel.</dt><dd>${esc(o.customers?.phone || '—')}</dd>
    <dt>${esc(L.date)}</dt><dd>${fmtDate(o.created_at)}</dd><dt>${esc(L.langL)}</dt><dd>${esc(o.lang.toUpperCase())}</dd>
    <dt>${esc(L.terms)}</dt><dd>${esc(o.terms_version)} · ${fmtDate(o.terms_accepted_at)} · ${esc(o.terms_lang.toUpperCase())}</dd>
    ${v2 ? '' : `<dt>${esc(L.token)}</dt><dd>${o.edit_token_hash ? (o.edit_token_revoked ? '✕' : '✓') + ` <button class="btn" id="revoke" ${o.edit_token_revoked ? 'disabled' : ''}>${esc(L.revoke)}</button>` : '—'}</dd>`}
    <dt>${esc(L.notesClient)}</dt><dd>${esc(o.client_notes || '—')}</dd></dl>
    <label class="f"><span>${esc(L.notesAdmin)}</span><textarea id="anotes" rows="2">${esc(o.admin_notes || '')}</textarea></label><button class="btn" id="saveNotes">${esc(L.save)}</button>
    ${Object.keys(urls).length ? `<h2 style="margin-top:14px">${esc(L.images)}</h2><div class="imgs">${Object.values(urls).map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt=""></a>`).join('')}</div>` : ''}</div>

   <div class="card"><h2>${esc(L.payment)}</h2><dl class="kv">
    <dt>${esc(L.amount)}</dt><dd><b>${m(o.amount_total, o.currency)}</b> (${lang === 'es' ? 'tarjeta' : 'card'} ${m(o.card_price, o.currency)} + extras ${m(o.extras_total, o.currency)} + ${lang === 'es' ? 'envío' : 'shipping'} ${m(o.shipping_cost, o.currency)}${o.design_review_fee ? ` + ${esc(t().drFeeT)} ${m(o.design_review_fee, o.currency)}` : ''})</dd>
    ${o.fx_rate ? `<dt>${esc(L.gbpEq)}</dt><dd>${m(gbpOf(o))}</dd><dt>${esc(L.fxUsed)}</dt><dd>1 GBP = ${esc(o.fx_rate)} ${esc(o.currency)}</dd>` : ''}
    <dt>${esc(L.paid)}</dt><dd>${fmtDate(o.paid_at)}</dd>
    <dt>Stripe</dt><dd>${o.stripe_payment_intent ? `<a href="https://dashboard.stripe.com/payments/${esc(o.stripe_payment_intent)}" target="_blank" rel="noopener">${esc(o.stripe_payment_intent)}</a>` : '—'}</dd></dl></div>

   <div class="card"><h2>${esc(L.physical)}</h2><dl class="kv">
    ${v2 ? '' : `<dt>${esc(L.nfcGift)}</dt><dd>${o.nfc_color ? `${o.nfc_free_qty} × ${esc(o.nfc_color)}` : esc(L.none)}</dd>`}
    ${(o.order_items || []).map((i) => `<dt>${i.quantity} ×</dt><dd>${esc(lang === 'es' ? i.name_es : i.name_en)} · ${m(i.unit_price, o.currency)}${i.has_nfc ? ' · NFC' : ''}</dd>`).join('')}
    <dt>${esc(L.shipping)}</dt><dd>${o.shipping_zone_name || o.shipping_zones ? `${esc([o.shipping_zone_name || o.shipping_zones.zone, a?.city].filter(Boolean).join(' · '))} · ${m(o.shipping_cost, o.currency)}` : '—'}</dd>
    <dt>${esc(L.address)}</dt><dd>${o.shipping_address ? esc([a.name, a.line1, a.line2, a.city, a.postcode, lang === 'es' && a.country === 'United Kingdom' ? t().ZC[a.country] : a.country].filter(Boolean).join(', ')) : '—'}</dd></dl>
    ${o.shipping_status !== 'not_required' ? `<div class="row" style="margin-top:10px"><select id="shipst">${Object.entries(L.SH).filter(([k]) => k !== 'not_required').map(([k, l]) => `<option value="${k}" ${k === o.shipping_status ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select><button class="btn" id="saveShip">${esc(L.save)}</button>
     <input id="track" placeholder="${esc(L.tracking)}" value="${esc(o.tracking_number || '')}"><button class="btn p" id="shipNow">${esc(L.markShipped)}</button></div>` : ''}</div>

   ${brief}${engraved}

   ${o.domain_type === 'custom' ? `<div class="card"><h2>${esc(L.dns)}</h2><p><b>${esc(o.custom_domain)}</b> — ${esc(o.domain_status || '—')}</p><div id="dnsRecs"></div><button class="btn" id="chkDom" ${o.domain_repo ? '' : 'disabled'}>${esc(L.checkDomain)}</button></div>` : ''}

   <div class="card"><h2>${esc(L.changes)}</h2>${changes.length ? `<div class="tw"><table>${changes.map((c) => `<tr><td>${fmtDate(c.created_at)}</td><td>${st(c.status, 'CH')}</td><td>${c.is_free ? (lang === 'es' ? 'Gratis' : 'Free') : m(c.amount)}</td><td>${esc(c.client_notes || '')}</td>
     <td><button class="btn" data-chview="${c.id}">${esc(L.view)}</button> <a class="btn" href="../v1/?admin=${o.id}&change=${c.id}">✎</a>
     ${['pending_review', 'approved'].includes(c.status) ? `<button class="btn p" data-chpub="${c.id}">${esc(L.publishChange)}</button> <button class="btn d" data-chrej="${c.id}">${esc(L.reject)}</button>` : ''}</td></tr>`).join('')}</table></div>` : `<p class="muted">${esc(L.noChanges)}</p>`}</div>
  </div></div>`);

  $('#main').insertAdjacentHTML('beforeend', `<p><a class="btn" href="#/orders">${esc(L.backOrders)}</a></p>`);
  $('#viewAsO').onclick = () => viewAs(o.contact_email);
  const upd = async (patch, msg = L.saved) => { check(await sb.from('orders').update(patch).eq('id', o.id)); toast(msg); };
  $('#saveStatus').onclick = async () => { const v = $('#status').value; if (v === o.status) return; if (!confirm(L.confStatus(L.S[o.status], L.S[v]))) return; await upd({ status: v }); route(); };
  $('#cancel').onclick = async () => { if (confirm(L.confirmCancel)) { await upd({ status: 'cancelled' }); route(); } };
  $('#saveNotes').onclick = () => upd({ admin_notes: $('#anotes').value });
  $('#publish').onclick = async (e) => {
    const slug = $('#slug')?.value, moved = v2 && o.slug && slugify(slug) !== o.slug;   // the V2 customer already has this address
    if (moved && !confirm(L.slugWarn(o.slug, slugify(slug)))) return;
    if (!confirm(L.confirmPublish)) return;
    e.target.disabled = true;
    try { const r = await fn('publish-card', { order_id: o.id, slug, ...(moved ? { confirm_slug_change: true } : {}) }); toast('✓ ' + r.url); route(); } finally { e.target.disabled = false; }
  };
  $('#unpub') && ($('#unpub').onclick = async () => { if (confirm(L.unpublish + '?')) { await fn('admin-tools', { action: 'unpublish', order_id: o.id }); route(); } });
  $('#openV2') && ($('#openV2').onclick = openV2Admin);
  $('#revoke') && ($('#revoke').onclick = async () => { await fn('admin-tools', { action: 'revoke_token', order_id: o.id }); route(); });
  $('#saveShip') && ($('#saveShip').onclick = async () => { const s = $('#shipst').value; await upd({ shipping_status: s, ...(s === 'delivered' ? { delivered_at: new Date().toISOString() } : {}) }); route(); });
  $('#shipNow') && ($('#shipNow').onclick = async () => { await fn('admin-tools', { action: 'ship', order_id: o.id, tracking: $('#track').value }); route(); });
  if ($('#dnsRecs')) {
    const recs = dnsRecords(o.custom_domain, pagesHost);
    $('#dnsRecs').innerHTML = `<div class="tw"><table><tr><th>${lang === 'es' ? 'Tipo' : 'Type'}</th><th>${esc(t().hostT)}</th><th>${lang === 'es' ? 'Valor' : 'Value'}</th></tr>${recs.map((r) => `<tr><td>${r.type}</td><td><code>${esc(r.host)}</code></td><td><code>${esc(r.value)}</code></td></tr>`).join('')}</table></div>`;
    $('#chkDom').onclick = async () => { const r = await fn('admin-tools', { action: 'domain_status', order_id: o.id }); toast(`${r.status} · ${r.detail || ''}`); setTimeout(route, 800); };
  }
  $$('[data-chview]').forEach((b) => b.onclick = async () => { const c = changes.find((x) => x.id === b.dataset.chview); $('iframe.pv').srcdoc = (await previewHTML(c.config)).html; window.scrollTo(0, 0); });
  $$('[data-chpub]').forEach((b) => b.onclick = async () => { if (!confirm(L.confirmPublish)) return; b.disabled = true; await fn('publish-card', { order_id: o.id, change_id: b.dataset.chpub, slug: $('#slug')?.value }); route(); });
  $$('[data-chrej]').forEach((b) => b.onclick = async () => { check(await sb.from('changes').update({ status: 'rejected' }).eq('id', b.dataset.chrej)); route(); });
}
// V2: approved proof of each personalised accessory. Nothing is produced before the payment is confirmed.
/* Digital Card Design Brief saved with a Design Support order (23 Dec 2026). Every value is escaped. */
async function briefHTML(o) {
  const b = o.config?.brief, C = o.config || {}, L = t().BR;
  if (!b || !b.saved) return '';
  const v = (x) => esc(x || '') || `<span class="muted">${esc(L.klicks)}</span>`, row = (k, x) => `<dt>${esc(fl(k))}</dt><dd style="white-space:pre-wrap">${x}</dd>`;
  const files = await Promise.all((b.files || []).filter((f) => f.path).map(async (f) => `<a href="${esc(await signed(f.path))}" target="_blank" rel="noopener">${esc(f.name)}</a>`));
  const B = C.biz || {}, pubs = Object.entries(b.pub || {}).filter(([, on]) => on).map(([k]) => k).join(', ');
  const btns = (C.buttons || []).map((x) => `${esc(x.label || '—')} · ${esc(x.value || x.action)}${b.prio?.[x.id] === 'featured' ? ' · ★' : ''}${b.pend?.[x.id] ? ` · ${esc(L.pending)}` : ''}`).join('<br>');
  const soc = (C.social?.items || []).map((x) => `${esc(x.net)} · ${esc(x.url || '—')}${(b.socVis?.[x.net] || 'show') === 'hide' ? ` · ${esc(L.hidden)}` : ''}${b.socPend?.[x.net] ? ` · ${esc(L.pending)}` : ''}`).join('<br>');
  return `<div class="card"><h3>${esc(L.t)}</h3><p class="muted">${esc(L.p)}</p><dl class="kv">
    ${row(L.mode, esc(b.mode === 'refine' ? L.refine : L.scratch))}${row(L.saved, esc(fmtDate(b.at)))}
    <dt><b>${esc(L.biz)}</b></dt><dd></dd>${row('Name · role · business', esc([B.name, B.title, B.company].filter(Boolean).join(' · ')))}${row('Sector', esc(C.sector || ''))}${row('Tagline', v(b.tagline))}${row('Description', esc(B.desc || ''))}
    ${row('Audience', v(b.aud))}${row('Goal', v(b.goal))}${row('Card language', esc((b.cardLang || '').toUpperCase()))}${row('Location', esc(B.address || ''))}
    <dt><b>${esc(L.brand)}</b></dt><dd></dd>${row('Style', v(b.style))}${row('Freedom', v(b.freedom))}${row('Colours', v(b.colours))}${row('Typography', v(b.font))}${row('Header', v(b.header))}${row('Logo / photo / banner', v(b.assets))}${row('Layout', v(b.layout))}${row('Buttons / icons', v(b.btnStyle))}
    ${row(L.files, files.join('<br>') || esc(L.none))}${row('Reference', esc(b.refs || ''))}
    <dt><b>${esc(L.links)}</b></dt><dd></dd>${row(L.pub, esc(pubs || '—'))}${row('Map link', esc(b.loc || ''))}${row('WhatsApp', esc([b.wa, b.waNum].filter(Boolean).join(' · ')))}${row('Buttons', btns || '—')}${row('Social', soc || '—')}${row('Social icons', v(b.socStyle))}
    <dt><b>${esc(L.review)}</b></dt><dd></dd>${row('Must include', esc(b.must || '—'))}${row('Avoid', esc(b.avoid || '—'))}${row('Instructions', esc(b.extra || '—'))}</dl></div>`;
}
async function personalisedHTML(o) {
  const L = t(), items = (o.order_items || []).filter((i) => i.personalisation), base = PUBLIC.CARDS_BASE_URL.replace(/\/$/, '');
  if (!items.length) return '';
  const cards = await Promise.all(items.map(async (i) => {
    const p = i.personalisation, shots = await Promise.all(['front', 'back', 'logo'].map(async (k) => [k, p[k] ? await signed(p[k]) : '']));
    const old = p.qr_url !== `${base}/${o.slug}`;
    return `<h2 style="margin-top:14px">${i.quantity} × ${esc(lang === 'es' ? i.name_es : i.name_en)} <small class="muted">${esc(i.code)}</small></h2>
     <div class="imgs proof">${shots.map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="${esc(L[k])}"><small>${esc(L[k])}</small></a>`).join('')}</div>
     <dl class="kv"><dt>${esc(L.qrAddr)}</dt><dd><a href="${esc(p.qr_url)}" target="_blank" rel="noopener">${esc(p.qr_url)}</a>${old ? `<br><span class="err">${esc(L.qrOld)}</span>` : ''}</dd>
      <dt>${esc(L.size)}</dt><dd>${esc(p.logo_scale)}% · ${esc(p.size_mm)} mm</dd><dt>${esc(L.position)}</dt><dd>x ${esc(p.position?.x)} · y ${esc(p.position?.y)}</dd>
      ${p.top_text != null ? `<dt>${esc(L.texts)}</dt><dd>${esc(p.top_text || '—')} / ${esc(p.bottom_text || '—')}</dd>` : ''}
      <dt>${esc(L.design)}</dt><dd>${esc(p.design_version)} · ${fmtDate(p.approved_at)}</dd></dl>`;
  }));
  const ok = o.paid_at && o.status !== 'cancelled';
  return `<div class="card"><p class="${ok ? 'ok' : 'err'}" style="margin:0">${esc(ok ? L.produce : L.noProduce)}</p>${cards.join('')}</div>`;
}
// The V2 builder asks for an admin key: it is this session, copied by the admin and valid for one hour.
async function openV2Admin() {
  const { data: { session } } = await sb.auth.getSession();
  try { await navigator.clipboard.writeText(session.access_token); } catch { prompt(t().keyCopied, session.access_token); }
  alert(t().keyCopied); window.open('../#admin', '_blank', 'noopener');
}

// ------------------------------------------------------------ enquiries · list + detail (existing statuses kept)
const ENQ = ['Received', 'Under review', 'Awaiting information', 'Proposal sent', 'Unable to proceed', 'Closed'];   // Consolidated Review 12
const enqSt = (s) => `<span class="st ${s === 'Received' ? 'new_paid' : s === 'Closed' || s === 'Unable to proceed' ? '' : s === 'Proposal sent' ? 'published' : 'in_review'}">${esc(t().EQ?.[s] || s)}</span>`;
async function enquiriesView() {
  const L = t(), rows = check(await sb.from('enquiries').select('id, ref, type, business, email, status, created_at').order('created_at', { ascending: false }).limit(1000));
  const n = (...ss) => rows.filter((r) => ss.includes(r.status)).length;
  await shell('enquiries', `${pageHead(L.enquiries, L.enqP)}${tiles([[L.EQT.new, n('Received')], [L.EQT.progress, n('Under review', 'Awaiting information')], [L.EQT.quote, n('Proposal sent')], [L.EQT.closed, n('Closed', 'Unable to proceed')]])}
   <div class="card"><h3>${esc(L.enqList)}</h3><div class="bar"><input id="q" type="search" placeholder="${esc(L.searchEnq)}">
    <select id="fs" aria-label="${esc(L.status)}"><option value="">${esc(L.allStatuses)}</option>${ENQ.map((s) => `<option value="${s}">${esc(L.EQ?.[s] || s)}</option>`).join('')}</select>
    <select id="ft" aria-label="${esc(L.type)}"><option value="">${esc(L.allTypes)}</option>${Object.entries(L.T).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></div>
   <div class="tw"><table><thead><tr><th>${esc(L.ref)}</th><th>${esc(L.type)}</th><th>${esc(L.business)}</th><th>${esc(L.email)}</th><th>${esc(L.date)}</th><th>${esc(L.status)}</th><th></th></tr></thead><tbody>
   ${rows.map((r) => `<tr class="click" data-row="#/enquiry/${esc(r.ref)}" data-st="${esc(r.status)}" data-t="${esc(r.type)}" data-s="${esc(JSON.stringify([r.ref, r.business, r.email]).toLowerCase())}"><td>${esc(r.ref)}</td><td>${esc(L.T[r.type] || r.type)}</td><td>${esc(r.business)}</td><td>${esc(r.email)}</td><td>${fmtDay(r.created_at)}</td><td>${enqSt(r.status)}</td>${viewBtn(L)}</tr>`).join('')}</tbody></table></div>
   ${pager(L, L.noEnq)}</div>`);
  listing(['#q', '#fs', '#ft'], (r) => r.dataset.s.includes($('#q').value.toLowerCase()) && (!$('#fs').value || r.dataset.st === $('#fs').value) && (!$('#ft').value || r.dataset.t === $('#ft').value), L.showingE);
}
async function enquiryView(ref) {
  const L = t(), q = check(await sb.from('enquiries').select('*, enquiry_files(*), enquiry_status_history(*)').eq('ref', ref).single());
  const files = await Promise.all((q.enquiry_files || []).map(async (f) => ({ ...f, url: (await sb.storage.from('enquiry-files').createSignedUrl(f.path, 3600, { download: f.name })).data?.signedUrl || '' })));
  const F = q.fields || {}, contact = F.name || F.contact || F.fullName || '';
  const kv = (pairs) => `<dl class="kv2">${pairs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  await shell('enquiries', `<div class="dhead"><div><h1 class="ttl">${esc(L.enqN(q.ref))}</h1><p class="muted">${esc(L.T[q.type] || q.type)} · ${esc(fmtDay(q.created_at))}</p></div>${enqSt(q.status)}</div>
  <div class="g2 ops">
   <div class="card"><h3>${esc(L.contactD)}</h3>${kv([[L.business, esc(q.business)], [L.contact, esc(contact || '—')], [L.email, `<a href="mailto:${esc(q.email)}">${esc(q.email)}</a>`], [L.date, esc(fmtDay(q.created_at))], [L.langL, esc((q.lang || '').toUpperCase())]])}<p style="margin:10px 0 0"><a href="#/customer/${encodeURIComponent('acc:' + q.email.toLowerCase())}">${esc(L.custData)}</a></p></div>
   <div class="card"><h3>${esc(L.reqD)}</h3>${kv([[L.service, esc(L.T[q.type] || q.type)]])}<dl class="kv" style="margin-top:10px">${Object.entries(F).filter(([, v]) => v).map(([k, v]) => `<dt>${esc(fl(k))}</dt><dd style="white-space:pre-wrap">${esc(v)}</dd>`).join('')}
     <dt>${esc(L.files)}</dt><dd>${files.map((f) => `<a href="${esc(f.url)}">${esc(f.name)}</a> <small class="muted">${Math.ceil((f.size || 0) / 1024)} KB</small>`).join('<br>') || '—'}</dd></dl>
     ${q.draft ? `<details style="margin-top:10px"><summary class="muted">${esc(L.draft)}</summary><pre>${esc(q.draft)}</pre></details>` : ''}</div>
   <div class="card"><h3>${esc(L.intNotes)}</h3><p class="muted">${esc(L.intNotesP)}</p><textarea id="enotes" rows="5" placeholder="${esc(L.notePh)}">${esc(q.admin_notes || '')}</textarea><div class="acts" style="margin-top:10px"><button class="btn" id="nsv">${esc(L.saveNote)}</button></div></div>
   <div class="card"><h3>${esc(L.statusQuote)}</h3><label class="f"><span>${esc(L.enqStatus)}</span><select id="est">${ENQ.map((s) => `<option value="${s}" ${s === q.status ? 'selected' : ''}>${esc(L.EQ?.[s] || s)}</option>`).join('')}</select></label>
     <div class="row" style="justify-content:flex-end"><a class="btn" id="quote" href="mailto:${esc(q.email)}?subject=${encodeURIComponent(`Klicks · ${q.ref}`)}">${esc(L.prepQuote)}</a><button class="btn p" id="esv">${esc(L.saveCh)}</button></div>
     <p class="muted">${esc(L.quoteNote)}</p>
     <h4 class="hh">${esc(L.history)}</h4>${(q.enquiry_status_history || []).sort((a, b) => b.at.localeCompare(a.at)).map((x) => `<div class="lr"><span>${enqSt(x.status)}<small class="muted"> · ${esc(x.actor_email === 'system' ? t().sysT : x.actor_email || '')}</small></span><small class="muted">${fmtDate(x.at)}</small></div>`).join('') || `<p class="muted">${esc(L.noHist)}</p>`}</div>
  </div><p><a class="btn" href="#/enquiries">${esc(L.backEnq)}</a></p>`);
  $('#esv').onclick = async () => { const v = $('#est').value; if (v === q.status) return;
    if (DEMO) { Object.assign(sb.tables.enquiries.find((x) => x.ref === ref), { status: v }); sb.tables.enquiries.find((x) => x.ref === ref).enquiry_status_history.push({ at: new Date().toISOString(), status: v, actor_email: 'prueba' }); toast(L.saved); route(); return; }
    await fn(`builder-v2/enquiry/${encodeURIComponent(ref)}/status`, { status: v }); toast(L.saved); route(); };
  $('#nsv').onclick = async () => { const v = $('#enotes').value;
    if (DEMO) { sb.tables.enquiries.find((x) => x.ref === ref).admin_notes = v; toast(L.saved); return; }
    await fn(`builder-v2/enquiry/${encodeURIComponent(ref)}/notes`, { notes: v }); toast(L.saved); };
}

// same rule as the server (supabase/functions/_shared/util.ts)
function dnsRecords(domain, host) {
  const d = domain.toLowerCase(), labels = d.split('.');
  const apexLen = ['co.uk', 'org.uk', 'me.uk', 'ltd.uk', 'plc.uk', 'com.co', 'net.co', 'com.es', 'com.mx', 'com.ar', 'com.au', 'co.nz'].some((s) => d.endsWith('.' + s)) ? 3 : 2;
  if (labels.length <= apexLen) return ['185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153'].map((ip) => ({ type: 'A', host: '@', value: ip }));
  return [{ type: 'CNAME', host: labels.slice(0, labels.length - apexLen).join('.'), value: host }];
}

// ------------------------------------------------------------ customers (23 Dec 2026): every registered account and every buyer
const PLAN = (p) => (t().PLN[p] || '');
const cardState = (os) => { if (os.some((x) => x.status === 'published')) return 'published'; if (os.some((x) => !['cancelled', 'pending_payment'].includes(x.status))) return 'preparing'; if (os.some((x) => x.status === 'cancelled')) return 'inactive'; return 'none'; };
async function customerRows() {
  const cs = check(await sb.from('customers').select('*, orders(id, ref, status, plan:config->>plan, builder_version, slug, published_url, amount_total, currency, amount_total_gbp, created_at, changes(id, status))').order('created_at', { ascending: false }));
  const us = check(await sb.from('draft_users').select('id, email, name, lang, verified_at, created_at')) || [];
  const ds = check(await sb.from('drafts').select('id, user_id, order_ref')) || [];
  const byMail = new Map();
  for (const c of cs) { const k = c.email.toLowerCase(); const r = byMail.get(k) || { email: c.email, name: c.name, company: c.company, ids: [], orders: [], created_at: c.created_at }; r.ids.push(c.id); r.orders.push(...c.orders.filter((o) => o.status !== 'pending_payment')); byMail.set(k, r); }
  for (const u of us) { const k = u.email.toLowerCase(); const r = byMail.get(k) || { email: u.email, name: u.name || '', company: '', ids: [], orders: [], created_at: u.created_at }; r.account = u; byMail.set(k, r); }
  return [...byMail.values()].map((r) => ({ ...r, acc: r.account ? (r.account.verified_at ? 'verified' : 'unverified') : 'none', card: cardState(r.orders),
    plan: (r.orders.find((o) => o.status !== 'cancelled') || r.orders[0] || {}).plan || '',
    drafts: r.account ? ds.filter((d) => d.user_id === r.account.id && !d.order_ref).length : 0,
    cards: r.orders.filter((o) => o.status !== 'cancelled').length,
    openChanges: r.orders.reduce((n, o) => n + (o.changes || []).filter((ch) => ['pending_payment', 'pending_review', 'approved'].includes(ch.status)).length, 0) })).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}
async function customersView() {
  const L = t(), rows = await customerRows();
  const opt = (k, map) => `<select id="${k}" aria-label="${esc(L[k + 'L'])}"><option value="">${esc(L[k + 'A'])}</option>${Object.entries(map).map(([a, b]) => `<option value="${a}">${esc(b)}</option>`).join('')}</select>`;
  await shell('customers', `${pageHead(L.customers, L.custP)}${tiles([[L.customers, rows.length], [L.activeAcc, rows.filter((r) => r.acc === 'verified').length], [L.draftCards, rows.filter((r) => r.drafts && !r.cards).length], [L.changeReq, rows.reduce((n, r) => n + r.openChanges, 0)]])}
   <div class="card"><h3>${esc(L.custList)}</h3><div class="bar"><input id="q" type="search" placeholder="${esc(L.searchCust)}">${opt('fa', L.ACC)}${opt('fc', L.CARD)}${opt('fp', { digital: PLAN('digital'), support: PLAN('support') })}</div>
   <div class="tw"><table><thead><tr><th>${esc(L.custBiz)}</th><th>${esc(L.email)}</th><th>${esc(L.account)}</th><th>${esc(L.cardsN)}</th><th>${esc(L.orders)}</th><th>${esc(L.changesN)}</th><th>${esc(L.joined)}</th><th></th></tr></thead><tbody>
   ${rows.map((c) => `<tr class="click" data-row="#/customer/${encodeURIComponent(c.ids[0] || 'acc:' + c.email)}" data-a="${c.acc}" data-c="${c.card}" data-p="${esc(c.plan)}" data-s="${esc(JSON.stringify([c.name, c.company, c.email]).toLowerCase())}">
     <td><b>${esc(c.name || '—')}</b>${c.company ? `<br><small class="muted">${esc(c.company)}</small>` : ''}</td><td>${esc(c.email)}</td><td><span class="st acc-${c.acc}">${esc(L.ACC[c.acc])}</span></td>
     <td>${c.cards}${c.card !== 'none' ? ` <span class="st card-${c.card}">${esc(L.CARD[c.card])}</span>` : ''}</td><td>${c.orders.length}</td><td>${c.openChanges}</td><td>${fmtDay(c.created_at)}</td>${viewBtn(L)}</tr>`).join('')}</tbody></table></div>
   ${pager(L, L.noMatch)}</div>`);
  listing(['#q', '#fa', '#fc', '#fp'], (r) => r.dataset.s.includes($('#q').value.toLowerCase()) && (!$('#fa').value || r.dataset.a === $('#fa').value) && (!$('#fc').value || r.dataset.c === $('#fc').value) && (!$('#fp').value || r.dataset.p === $('#fp').value), L.showingC);
}
// View Customer Dashboard: the customer's own dashboard, opened in admin mode. The server checks the admin session and logs every view and correction.
async function viewAs(email, name) {
  const { data: { session } } = await sb.auth.getSession();
  localStorage.setItem('klicksAdminView', JSON.stringify({ email, name: name || '', token: session.access_token, admin: session.user.email, back: location.href, test: DEMO, exp: Date.now() + 3600e3 }));
  location.href = '../account/index.html?view=admin';
}
async function freeLeft(o) {
  const S = Object.fromEntries((check(await sb.from('settings').select('key, value')) || []).map((r) => [r.key, r.value]));
  if (!o) return null;
  const until = new Date(o.first_published_at || o.published_at || o.paid_at || o.created_at); until.setMonth(until.getMonth() + Number(S.free_change_months || 6));
  const used = (o.changes || []).filter((c) => c.is_free && c.status !== 'rejected').length;
  return Date.now() <= until.getTime() ? Math.max(0, Number(S.max_free_changes || 2) - used) : 0;
}
async function customerView(key) {
  const L = t(), kv = (pairs) => `<dl class="kv2">${pairs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  let c, u, orders = [];
  if (key.startsWith('acc:')) { const { data: k } = await sb.from('customers').select('id').eq('email', key.slice(4).toLowerCase()).maybeSingle(); if (k) key = k.id; }   // same person, with orders
  if (key.startsWith('acc:')) { u = check(await sb.from('draft_users').select('*').eq('email', key.slice(4)).maybeSingle()) || { email: key.slice(4) }; c = { email: u.email, name: u.name || u.email, company: '', created_at: u.created_at }; }
  else { c = check(await sb.from('customers').select('*, orders(*, changes(*))').eq('id', key).single()); u = check(await sb.from('draft_users').select('*').eq('email', c.email).maybeSingle()); orders = c.orders.filter((o) => o.status !== 'pending_payment').sort((a, b) => b.created_at.localeCompare(a.created_at)); }
  const acc = u && u.id ? (u.verified_at ? 'verified' : 'unverified') : 'none', o0 = orders.find((o) => o.status !== 'cancelled') || orders[0];
  const open = orders.reduce((n, o) => n + (o.changes || []).filter((ch) => ['pending_payment', 'pending_review', 'approved'].includes(ch.status)).length, 0), left = await freeLeft(o0);
  const dom = o0 ? (o0.domain_type === 'custom' ? o0.custom_domain : o0.slug) : '';
  await shell('customers', `<div class="dhead"><div><h1 class="ttl">${esc(c.name)}</h1><p class="muted">${esc([c.company, key.startsWith('acc:') ? '' : L.custN(key.slice(0, 8))].filter(Boolean).join(' · '))}</p></div><span class="st acc-${acc}">${esc(L.ACC[acc])}</span></div>
  <div class="g2 ops">
   <div class="card"><h3>${esc(L.accInfo)}</h3>${kv([[L.email, esc(c.email)], [L.account, esc(L.ACC[acc])], [L.plan, esc(PLAN(o0?.config?.plan) || '—')], [L.joined, esc(fmtDay(c.created_at))]])}
     ${c.phone ? `<p class="muted" style="margin:10px 0 0">Tel. ${esc(c.phone)}</p>` : ''}</div>
   <div class="card"><h3>${esc(L.digCard)}</h3>${kv([[L.cardSt, o0 ? esc(L.S[o0.status] || o0.status) : esc(L.CARD.none)], [L.domain, esc(dom || '—')]])}
     <div class="row" style="margin-top:14px"><button class="btn p" id="viewAs">${esc(L.viewAs)}</button>${o0 ? `<a class="btn" href="#/order/${o0.id}">${esc(L.viewOrder)}</a>` : ''}</div><p class="muted">${esc(L.viewAsP)}</p></div>
   <div class="card"><h3>${esc(L.ordBill)}</h3>${kv([[L.orders, String(orders.length)], [L.payment, esc(o0 ? (o0.paid_at ? L.paid : L.payPend) : '—')]])}${orders.length ? `<div class="row" style="margin-top:14px"><a class="btn" href="#ordlist">${esc(L.viewOrders)}</a></div>` : ''}</div>
   <div class="card"><h3>${esc(L.changeReq)}</h3>${kv([[L.openReq, String(open)], [L.freeCh, left == null ? '—' : esc(L.remaining(left))]])}${open ? `<div class="row" style="margin-top:14px"><a class="btn" href="#/order/${(orders.find((o) => (o.changes || []).some((ch) => ['pending_payment', 'pending_review', 'approved'].includes(ch.status))) || o0).id}">${esc(L.viewReq)}</a></div>` : ''}</div>
  </div>
  ${orders.length ? `<div class="card" id="ordlist"><h3>${esc(L.history)}</h3><div class="tw"><table>${orders.map((o) => `<tr class="click" data-id="${o.id}"><td>${esc(o.ref || '')}<br><small class="muted">${fmtDay(o.created_at)}</small></td><td>${st(o.status)}</td><td>${esc(PLAN(o.config?.plan) || '')}</td><td>${m(o.amount_total, o.currency)}${eqGbp(o)}</td><td>${esc(o.published_url || '')}</td></tr>
   ${(o.changes || []).map((ch) => `<tr><td style="padding-left:28px">${fmtDate(ch.created_at)}</td><td>${st(ch.status, 'CH')}</td><td>${ch.is_free ? esc(L.free) : m(ch.amount)}</td><td colspan="2">${esc(ch.client_notes || '')}</td></tr>`).join('')}`).join('')}</table></div></div>` : ''}
  <div class="row" style="justify-content:space-between"><a class="btn" href="#/customers">${esc(L.backCust)}</a><span class="row"><button class="btn" id="exp">${esc(L.export)}</button><button class="btn d" id="del">${esc(L.erase)}</button></span></div>`);
  $('#viewAs').onclick = () => viewAs(c.email, [c.name, c.company].filter(Boolean).join(' / '));
  $$('tr[data-id]').forEach((r) => r.onclick = () => { location.hash = '#/order/' + r.dataset.id; });
  $$('a[href="#ordlist"]').forEach((a) => a.onclick = (e) => { e.preventDefault(); $('#ordlist').scrollIntoView({ behavior: 'smooth' }); });
  const who = key.startsWith('acc:') ? { email: key.slice(4) } : { customer_id: key };
  $('#exp').onclick = async (e) => { const b = e.target; b.disabled = true; try { toast(L.exporting); await exportCustomer(who); } catch { /* the message is already on screen */ } finally { b.disabled = false; } };
  $('#del').onclick = () => eraseCustomer(who, c.email);
}
// Everything held about one person (their exact email): datos.json + their files, in one ZIP made in this browser.
async function exportCustomer(who) {
  const L = t(), d = await fn('admin-tools', { action: 'export_customer', ...who }), parts = [];
  let bad = 0;
  for (const f of d.files) { const { data, error } = await sb.storage.from(f.bucket).download(f.path); if (error || !data) bad++; else parts.push([`archivos/${f.bucket}/${f.path}`, new Uint8Array(await data.arrayBuffer())]); }
  if (bad) { toast(L.expFail(bad), true); throw new Error('files'); }   // never hand over an incomplete copy
  const a = document.createElement('a'); a.href = URL.createObjectURL(zip([['datos.json', new TextEncoder().encode(JSON.stringify(d, null, 2))], ...parts])); a.download = `klicks-datos-${new Date().toISOString().slice(0, 10)}.zip`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
/** ZIP without compression (images and PDF are already compressed) */
function zip(files) {
  const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const out = [], dir = []; let at = 0;
  const head = (sig, sizes, name, extra) => { const v = new DataView(new ArrayBuffer(sizes)); sig(v); return [new Uint8Array(v.buffer), name, ...extra]; };
  for (const [path, body] of files) {
    const name = new TextEncoder().encode(path), c = crc(body), offset = at;
    const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 8, 0x21, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, body.length, true); v.setUint32(o + 18, body.length, true); v.setUint16(o + 22, name.length, true); };
    for (const x of head((v) => { v.setUint32(0, 0x04034b50, true); common(v, 4); }, 30, name, [body])) { out.push(x); at += x.length; }
    dir.push(...head((v) => { v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); common(v, 6); v.setUint32(42, offset, true); }, 46, name, []));
  }
  const size = dir.reduce((n, x) => n + x.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
  return new Blob([...out, ...dir, new Uint8Array(end.buffer)], { type: 'application/zip' });
}
// Erase: first the number of records of each kind, then the email typed by hand. The server counts again and stops if anything changed.
function eraseCustomer(who, email) {
  const L = t().ER; let seen = null;
  modal(`<div class="mh"><div><h2>${esc(L.t)}</h2><p class="muted">${esc(L.p)} <b>${esc(email)}</b></p></div><button class="x" data-x aria-label="${esc(t().close)}">×</button></div>
    <p class="warn"><b>${esc(L.perm)}</b> ${esc(L.permP)}</p><div id="erRows" aria-live="polite"><p class="muted">${esc(L.load)}</p></div><p id="erKeep"></p>
    <label class="f"><span>${esc(L.type)}</span><input id="erMail" autocomplete="off" autocapitalize="none" spellcheck="false" disabled></label>
    <p class="err" id="erMsg" role="alert"></p><div class="acts"><button class="btn" data-x>${esc(t().cancel)}</button><button class="btn d" id="erGo" disabled>${esc(L.go)}</button></div>`, (d, close) => {
    const inp = $('#erMail', d), go = $('#erGo', d), msg = $('#erMsg', d), ready = () => { go.disabled = !seen || !!seen.counts.mixed || inp.value.trim().toLowerCase() !== email.toLowerCase(); };
    const count = async () => {
      seen = null; ready(); seen = await fn('admin-tools', { action: 'erase_preview', ...who });
      const n = { ...seen.counts, files: seen.files };
      $('#erRows', d).innerHTML = Object.entries(L.N).map(([k, x]) => `<div class="kvr"><span>${esc(x)}</span><b data-er="${k}">${n[k]}</b></div>`).join('');
      $('#erKeep', d).textContent = L.keep(n.paid_orders); if (n.mixed) msg.textContent = L.mixed; inp.disabled = !!n.mixed; ready();   // no focus here: the list is read from the top
    };
    inp.oninput = ready; count().catch(close);
    go.onclick = async () => {
      go.disabled = inp.disabled = true; msg.textContent = '';
      try { await fn('admin-tools', { action: 'erase_customer', ...who, counts: seen.counts, files: seen.files, confirm: inp.value }); close(); toast(L.done); location.hash = '#/customers'; }
      catch (e) { const m = String(e.message); $('#toast')?.classList.remove('on'); await count().catch(() => {}); msg.textContent = m === 'mixed_orders' ? L.mixed : L[m] || m; }
    };
  });
}

// ------------------------------------------------------------ products · catalogue + edit (23 Dec 2026)
const ACC_PHOTO = { 'KLC-NFC-PT-01': '01-nfc-phone-tags.webp', 'KLC-NFC-MC-01': '02-metal-nfc-card-standard.webp', 'KLC-NFC-KR-01': '03-nfc-keyring-standard.webp', 'KLC-QR-KR-01': '04-personalised-metal-qr-keyring.webp', 'KLC-NFC-MC-02': '05-personalised-metal-nfc-card.webp' };
const photoUrl = (p) => (p.builder_version === 2 && ACC_PHOTO[p.code] ? `../accessories/${ACC_PHOTO[p.code]}` : p.photo_path ? `${PUBLIC.SUPABASE_URL}/storage/v1/object/public/product-photos/${p.photo_path}` : '');
async function productsView(id) {
  if (id) return productEdit(id);
  const L = t(), rows = check(await sb.from('products').select('*').order('sort_order'));
  const v2 = rows.filter((p) => p.builder_version === 2).length;
  await shell('products', `${pageHead(L.products, L.prodP)}${tiles([[L.products, rows.length, L.curCat], [L.v2p, v2, L.current], [L.legacyP, rows.length - v2, L.current]])}
   <div class="card"><div class="hrow"><h3>${esc(L.prodCat)}</h3><button class="btn" id="add">${esc(L.addProduct)}</button></div><div class="bar" style="margin-top:10px"><input id="q" type="search" placeholder="${esc(L.searchProd)}">
    <select id="fv" aria-label="${esc(L.catalogue)}"><option value="2">${esc(L.v2p)}</option><option value="1">${esc(L.legacyP)}</option><option value="">${esc(L.allProd)}</option></select>
    <select id="fs" aria-label="${esc(L.status)}"><option value="">${esc(L.allStatuses)}</option><option value="1">${esc(L.active)}</option><option value="0">${esc(L.inactive)}</option></select></div>
   <div class="tw"><table><thead><tr><th>${esc(L.product)}</th><th>SKU</th><th>${esc(L.priceGbp)}</th><th>NFC</th><th>${esc(L.status)}</th><th>${esc(L.order)}</th><th></th></tr></thead><tbody>
   ${rows.map((p) => `<tr class="click" data-row="#/products/${p.id}" data-v="${p.builder_version}" data-a="${p.active ? 1 : 0}" data-s="${esc(JSON.stringify([p.name_en, p.name_es, p.code]).toLowerCase())}">
     <td><span class="prow">${photoUrl(p) ? `<img src="${esc(photoUrl(p))}" alt="">` : '<i></i>'}<b>${esc(lang === 'es' ? p.name_es : p.name_en)}</b></span></td><td><code>${esc(p.code || '—')}</code></td><td>£${(p.price / 100).toFixed(2)}</td><td>${esc(p.has_nfc ? L.yes : L.no)}</td>
     <td><span class="pill ${p.active ? 'ok' : ''}">${esc(p.active ? L.active : L.inactive)}</span></td><td>${p.sort_order}</td><td class="vcol"><button class="btn sm" data-view>${esc(L.edit2)}</button></td></tr>`).join('')}</tbody></table></div>
   ${pager(L, L.noProd)}<p class="muted">${esc(L.prodNote)}</p></div>`);
  listing(['#q', '#fv', '#fs'], (r) => r.dataset.s.includes($('#q').value.toLowerCase()) && (!$('#fv').value || r.dataset.v === $('#fv').value) && (!$('#fs').value || r.dataset.a === $('#fs').value), (n, all) => L.nOfP(n, all, rows.length));
  $('#add').onclick = async () => { const r = check(await sb.from('products').insert({ name_en: 'New product', name_es: 'Nuevo producto', price: 100, active: false, sort_order: rows.length + 1 }).select('id').single()); location.hash = '#/products/' + (r?.id || ''); };
}
async function productEdit(id) {
  const L = t(), p = check(await sb.from('products').select('*').eq('id', id).single()), img = photoUrl(p);
  await shell('products', `<div class="dhead"><div><h1 class="ttl">${esc(L.editProd)}</h1><p class="muted">${esc(lang === 'es' ? p.name_es || p.name_en : p.name_en)}${p.code ? ' · ' + esc(p.code) : ''}</p></div><span class="pill ${p.active ? 'ok' : ''}">${esc(p.active ? L.active : L.inactive)}</span></div>
  <div class="g2 ops">
   <div class="card"><h3>${esc(L.prodDet)}</h3><label class="f"><span>${esc(L.nameEn)}</span><input id="pNe" value="${esc(p.name_en)}"></label><label class="f"><span>${esc(L.nameEs)}</span><input id="pNs" value="${esc(p.name_es)}"></label>${p.code ? `<p class="muted">SKU <code>${esc(p.code)}</code></p>` : ''}</div>
   <div class="card"><h3>${esc(L.prodPhoto)}</h3><div class="phbox">${img ? `<img src="${esc(img)}" alt="">` : '<i></i>'}<div><b>${esc(img ? L.photoOrig : L.photoNone)}</b><p class="muted">${esc(L.photoRule)}</p>
     ${p.builder_version === 2 ? `<p class="muted">${esc(L.photoV2)}</p>` : `<label class="btn">${esc(L.changePhoto)}<input type="file" accept="image/jpeg,image/png,image/webp" id="pPh" class="sr"></label>`}</div></div></div>
   <div class="card"><h3>${esc(L.descs)}</h3><label class="f"><span>${esc(L.descEn)}</span><textarea id="pDe" rows="3">${esc(p.desc_en || '')}</textarea></label><label class="f"><span>${esc(L.descEs)}</span><textarea id="pDs" rows="3">${esc(p.desc_es || '')}</textarea></label></div>
   <div class="card"><h3>${esc(L.availPrice)}</h3><div class="g2 tight"><label class="f"><span>${esc(L.priceGbp)}</span><input id="pPr" inputmode="decimal" value="${(p.price / 100).toFixed(2)}"></label><label class="f"><span>${esc(L.dispOrder)}</span><input id="pOr" type="number" step="1" value="${p.sort_order}"></label></div>
     <div class="row" style="gap:24px">${toggle('pAc', p.active, L.active)}${toggle('pNfc', p.has_nfc, L.nfcOn)}</div>
     ${p.colours ? `<div class="f" style="margin-top:8px"><span>${esc(L.colours)}</span><div class="chips">${p.colours.map((c) => `<label class="chip"><input type="checkbox" data-colour="${esc(c.id)}" ${c.active ? 'checked' : ''}>${esc(c.id)}</label>`).join('')}</div></div>` : ''}
     <p class="muted">${esc(L.priceRule)}</p></div>
  </div>
  <div class="row" style="justify-content:space-between"><a class="btn" href="#/products">${esc(L.backProd)}</a><span class="row"><button class="btn" id="pCancel">${esc(L.cancel)}</button><button class="btn p" id="pSave">${esc(L.saveCh)}</button></span></div>`);
  $('#pCancel').onclick = () => productEdit(id);
  $('#pSave').onclick = async () => {
    const price = Math.round(parseFloat(String($('#pPr').value).replace(/[^0-9.]/g, '')) * 100);
    if (!$('#pNe').value.trim() || !$('#pNs').value.trim() || !(price >= 0)) { toast(L.prodNeed, true); return; }
    const patch = { name_en: $('#pNe').value.trim(), name_es: $('#pNs').value.trim(), desc_en: $('#pDe').value.trim(), desc_es: $('#pDs').value.trim(), price, sort_order: Math.round(Number($('#pOr').value) || 0), active: $('#pAc').checked, has_nfc: $('#pNfc').checked };
    const cs = $$('[data-colour]'); if (cs.length) patch.colours = cs.map((i) => ({ id: i.dataset.colour, active: i.checked }));
    check(await sb.from('products').update(patch).eq('id', id)); toast(L.saved); productEdit(id);
  };
  if ($('#pPh')) $('#pPh').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return; if (DEMO) { toast(L.demoNA); return; }
    const path = `${id}-${Date.now()}.${f.type.split('/')[1]}`;
    check(await sb.storage.from('product-photos').upload(path, f, { contentType: f.type }));
    check(await sb.from('products').update({ photo_path: path }).eq('id', id)); productEdit(id);
  };
}

// ------------------------------------------------------------ settings (Settings UI Proposal V2, 23 Dec 2026)
// Seven tabs; each saves only its own keys. Pending values are saved as null and always shown as "Not configured" — never as approved.
const TABS = ['general', 'plans', 'shipping', 'legal', 'security', 'brand', 'advanced'];
let SET = null;   // settings + zones loaded for the current visit
async function loadSettings() {
  const rows = check(await sb.from('settings').select('*'));
  SET = { S: Object.fromEntries(rows.map((r) => [r.key, r])), zones: check(await sb.from('shipping_zones').select('*').order('sort_order')) };
}
const sv = (k) => SET.S[k]?.value;
const p2 = (x) => (x == null ? '' : (x / 100).toFixed(2));
const toPence = (v) => (String(v).trim() === '' ? null : Math.round(parseFloat(String(v).replace(/[^0-9.]/g, '')) * 100));
const fld = (id, label, val, o = {}) => `<label class="f"><span>${esc(label)}</span><input id="${id}" ${o.type ? `type="${o.type}"` : ''} ${o.attrs || ''} value="${esc(val ?? '')}" placeholder="${esc(o.ph || '')}">${o.help ? `<small class="muted">${esc(o.help)}</small>` : ''}</label>`;
const badge = (ok, a, b) => `<span class="pill ${ok ? 'ok' : 'pend'}">${esc(ok ? a : b)}</span>`;
const toggle = (id, on, label) => `<label class="tg"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span class="tr" aria-hidden="true"></span><span>${esc(label)}</span></label>`;
/** The builder's own catalogue (generated copy of app/index.html): the £10 example uses the same calculation as the checkout */
let KDX = null;
async function loadKD() {
  if (KDX) return;
  try { if (!DEMO) await new Promise((ok, ko) => { const x = document.createElement('script'); x.src = '../account/engine.js'; x.onload = ok; x.onerror = ko; document.head.appendChild(x); }); KDX = (0, eval)('KD'); } catch { KDX = null; }
}
/** "1.25" or "1,25" → number; empty → null; a COP thousands separator ("1.234") → 'thousands'; anything else → NaN */
const fxNum = (v, cur) => { const x = String(v).trim(); if (!x) return null; if (cur === 'COP' && /^\d{1,3}([.,]\d{3})+$/.test(x)) return 'thousands'; return /^\d{1,7}([.,]\d{1,6})?$/.test(x) && Number(x.replace(',', '.')) > 0 ? Number(x.replace(',', '.')) : NaN; };
const FXC = ['USD', 'COP'], FXP = [['uk', 'fxUk'], ['co', 'fxCo'], ['other', 'fxOther']], FXR = { uk: 'GBP', co: 'COP', other: 'USD' };
async function saveKeys(obj) { for (const [k, v] of Object.entries(obj)) check(await sb.from('settings').update({ value: v }).eq('key', k)); }
function modal(html, bind) {
  const d = document.createElement('div'); d.className = 'mod'; d.innerHTML = `<div class="mbox" role="dialog" aria-modal="true">${html}</div>`; document.body.appendChild(d);
  const close = () => { d.remove(); document.removeEventListener('keydown', esck); }, esck = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esck); d.onclick = (e) => { if (e.target === d) close(); };
  $$('[data-x]', d).forEach((b) => b.onclick = close); bind && bind(d, close); const f = $('input,textarea,button', d); f && f.focus(); return close;
}
async function settingsView(tab) {
  tab = TABS.includes(tab) ? tab : 'general';
  await loadSettings(); if (tab === 'plans') await loadKD();
  const L = t(), body = { general: setGeneral, plans: setPlans, shipping: setShipping, legal: setLegal, security: setSecurity, brand: setBrand, advanced: setAdvanced }[tab]();
  await shell('settings', `<nav class="tabs" aria-label="${esc(L.settings)}">${TABS.map((k) => `<a href="#/settings/${k}" class="${k === tab ? 'on' : ''}" ${k === tab ? 'aria-current="page"' : ''}>${esc(L.TAB[k])}</a>`).join('')}</nav>
    <h2 class="st2">${esc(L.TT[tab][0])}</h2><p class="muted sub2">${esc(L.TT[tab][1])}</p>${body.html}
    <div class="acts"><button class="btn" id="sCancel">${esc(L.cancel)}</button><button class="btn p" id="sSave">${esc(L.saveCh)}</button></div>`);
  $('#sCancel').onclick = () => settingsView(tab);
  $('#sSave').onclick = async (e) => { e.target.disabled = true; try { const ok = await body.save(); if (ok !== false) { toast(L.saved); settingsView(tab); } } catch (er) { if (er && er.message) toast(er.message, true); } finally { e.target.disabled = false; } };
  body.bind && body.bind();
}
function setGeneral() {
  const L = t();
  return { html: `<div class="g2"><div class="card"><h3>${esc(L.bizContact)}</h3><p class="muted">${esc(L.bizContactP)}</p>${fld('sEmail', L.contactEmail, sv('contact_email'), { type: 'email' })}${fld('sWa', 'WhatsApp', sv('whatsapp'), { type: 'tel' })}</div>
    <div class="card"><h3>${esc(L.regional)}</h3><p class="muted">${esc(L.regionalP)}</p><label class="f"><span>${esc(L.currency)}</span><input id="sCur" value="${esc(t().gbpT)}" disabled><small class="muted">${esc(L.baseCur)}</small></label>
      <label class="f"><span>${esc(L.uiLang)}</span><select id="sLang"><option value="en" ${lang === 'en' ? 'selected' : ''}>English</option><option value="es" ${lang === 'es' ? 'selected' : ''}>Español</option></select></label></div></div>`,
    save: async () => { await saveKeys({ contact_email: $('#sEmail').value.trim(), whatsapp: $('#sWa').value.trim() }); lang = $('#sLang').value; localStorage.setItem('klicks-admin-lang', lang); } };
}
function setPlans() {
  const L = t(), terms = sv('plan_terms') || {}, cols = sv('nfc_colors') || [];
  const fx = sv('currency_fx') || {}, fxc = (c) => ({ rate: null, on: true, at: null, ...(fx[c] || {}) }), rule = { ...FXR, ...(fx.rule || {}) };
  const cond = (k) => (terms[k] && terms[k].en && terms[k].es ? L.condSet : L.condNone);
  const plan = (k, name, priceKey) => `<div class="card"><h3>${esc(name)}</h3>${badge(sv(priceKey) != null, L.configured, L.pending)}
     <div class="g2 tight"><label class="f"><span>${esc(L.priceGbp)}</span><input id="pr_${k}" inputmode="decimal" value="${sv(priceKey) == null ? '' : '£' + p2(sv(priceKey))}" placeholder="${esc(L.notConf)}"></label>
     <div class="f"><span>${esc(L.planCond)}</span><button class="btn" type="button" data-cond="${k}">${esc(L.editEnEs)}</button></div></div><small class="muted">${esc(cond(k))}</small></div>`;
  return { html: `<div class="g2">${plan('digital', PLAN('digital'), 'card_price')}${plan('support', PLAN('support'), 'support_plan_price')}
    <div class="card"><h3>${esc(L.nfcIncl)}</h3><div class="g2 tight">${fld('sNfcQ', L.qtyIncl, sv('nfc_free_qty'), { type: 'number', attrs: 'min="0" step="1"' })}
      <div class="f"><span>${esc(L.availCol)}</span><div class="chips">${['white', 'black'].map((c) => `<label class="chip"><input type="checkbox" data-col="${c}" ${cols.includes(c) ? 'checked' : ''}><i class="sw ${c}"></i>${esc(L.COL[c])}</label>`).join('')}</div></div></div></div>
    <div class="card"><h3>${esc(t().drFeeT)}</h3>${badge(sv('design_review_fee') != null, L.configured, L.pending)}<div class="g2 tight">${fld('sDrFee', L.priceGbp, sv('design_review_fee') == null ? '' : p2(sv('design_review_fee')), { attrs: 'inputmode="decimal"', ph: L.notConf })}</div><small class="muted">${esc(L.drFeeH)}</small></div>
    <div class="card"><h3>${esc(L.afterBuy)}</h3><div class="g3 tight">${fld('sMonths', L.freeMonths, sv('free_change_months'), { type: 'number', attrs: 'min="0"' })}${fld('sFree', L.freeCh, sv('max_free_changes'), { type: 'number', attrs: 'min="0"' })}${fld('sFee', L.extraCh, sv('change_fee') == null ? '' : p2(sv('change_fee')), { attrs: 'inputmode="decimal"', ph: L.notConf })}</div></div></div>
    <div class="card" id="fxCard"><h3>${esc(L.fxT)}</h3><p class="muted">${esc(L.fxP)}</p>
      <div class="g2 tight">${FXC.map((c) => `<div>${toggle('fxOn' + c, fxc(c).on !== false, L.fxOn(c))}${fld('fxR' + c, L.fxRate(c), fxc(c).rate, { attrs: 'inputmode="decimal" autocomplete="off"', ph: L.notConf, help: c === 'COP' ? L.fxCopH : '' })}<p class="muted" id="fxS${c}" style="margin:-6px 0 10px"></p></div>`).join('')}</div>
      <h4 class="hh">${esc(L.fxRuleT)}</h4><div class="g3 tight">${FXP.map(([k, l]) => `<label class="f"><span>${esc(L[l])}</span><select id="fxP_${k}">${['GBP', ...FXC].map((c) => `<option value="${c}" ${rule[k] === c ? 'selected' : ''}>${esc(L.fxCur[c])}</option>`).join('')}</select></label>`).join('')}</div>
      <p id="fxEx" aria-live="polite"></p><p class="err" id="fxErr" role="alert"></p></div>`,
    bind: () => { $$('[data-cond]').forEach((b) => b.onclick = () => editConditions(b.dataset.cond));
      const draw = () => { const v = Object.fromEntries(FXC.map((c) => [c, { rate: fxNum($('#fxR' + c).value, c), on: $('#fxOn' + c).checked }]));
        FXC.forEach((c) => { const ok = v[c].rate > 0; $('#fxS' + c).textContent = !v[c].on ? L.fxOff : !ok ? L.fxNone : fxc(c).at && fxc(c).rate === v[c].rate ? L.fxAt(fmtDate(fxc(c).at)) : ''; });
        if (KDX) $('#fxEx').textContent = `${L.fxEx} ` + ['GBP', ...FXC].map((c) => { const x = KDX.currencyFor('es', '', { ...v, rule: { other: c } }); return `${c}: ${KDX.moneyFmt(KDX.convert(1000, x), x.cur)}`; }).join(' · '); };
      FXC.forEach((c) => { $('#fxR' + c).oninput = draw; $('#fxOn' + c).onchange = draw; }); draw(); },
    save: async () => {
      const next = { rule: Object.fromEntries(FXP.map(([k]) => [k, $('#fxP_' + k).value])) };
      for (const c of FXC) { const r = fxNum($('#fxR' + c).value, c), was = fxc(c);
        const bad = r === 'thousands' ? L.fxThou : Number.isNaN(r) ? L.fxBad(c) : r === null && was.rate != null ? L.fxEmpty(c) : '';
        if (bad) { $('#fxErr').textContent = bad; $('#fxR' + c).focus(); return false; }
        next[c] = { rate: r, on: $('#fxOn' + c).checked, at: r === was.rate ? was.at : new Date().toISOString() }; }
      const same = FXP.every(([k]) => next.rule[k] === rule[k]) && FXC.every((c) => next[c].rate === fxc(c).rate && next[c].on === (fxc(c).on !== false));
      if (!same) check(await sb.from('settings').upsert({ key: 'currency_fx', value: next }, { onConflict: 'key' }));
      const num = (v) => (String(v).trim() === '' ? null : Number(v));
      await saveKeys({ card_price: toPence($('#pr_digital').value), support_plan_price: toPence($('#pr_support').value), nfc_free_qty: num($('#sNfcQ').value),
        nfc_colors: $$('[data-col]').filter((i) => i.checked).map((i) => i.dataset.col), free_change_months: num($('#sMonths').value), max_free_changes: num($('#sFree').value), change_fee: toPence($('#sFee').value), design_review_fee: toPence($('#sDrFee').value) });
    } };
}
function editConditions(k) {
  const L = t(), terms = { ...(sv('plan_terms') || {}) }, cur = terms[k] || {};
  modal(`<div class="mh"><div><h2>${esc(L.editCondT)}</h2><p class="muted">${esc(PLAN(k))} · ${esc(L.editCondP)}</p></div><button class="x" data-x aria-label="${esc(L.close)}">×</button></div>
    <label class="f"><span>English (EN)</span><textarea id="cEn" rows="4" placeholder="Not configured">${esc(cur.en || '')}</textarea></label>
    <label class="f"><span>Español (ES)</span><textarea id="cEs" rows="4" placeholder="Sin configurar">${esc(cur.es || '')}</textarea></label>
    <p class="muted">${esc(L.condRule)}</p><div class="acts"><button class="btn" data-x>${esc(L.cancel)}</button><button class="btn p" id="cSave">${esc(L.saveCh)}</button></div>`, (d, close) => {
    $('#cSave', d).onclick = async () => { const en = $('#cEn', d).value.trim(), es = $('#cEs', d).value.trim();
      if (!!en !== !!es) { toast(L.condBoth, true); return; }
      terms[k] = en && es ? { en, es } : null; await saveKeys({ plan_terms: terms }); close(); toast(L.saved); settingsView('plans'); };
  });
}
/* Delivery by city (25 Dec 2026). The server only knows these two countries; cityKey must match the one in app/index.html (KD.cityKey). */
const ZC = ['United Kingdom', 'International'];
const cityKey = (c) => String(c ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const zoneCities = (z) => (z.cities || []).filter((c) => cityKey(c));
/** "£4.50", "4.5" or "4,50" → pence; empty → null; anything else → NaN */
const zoneRate = (v) => { const x = String(v).trim(); if (!x) return null; const m = x.match(/^£?\s*(\d{1,5})(?:[.,](\d{1,2}))?$/); return m ? m[1] * 100 + Number((m[2] || '').padEnd(2, '0')) : NaN; };
/** What prevents an active zone from being used, or '' */
function zoneIssue(z, zones) {
  const L = t(), same = zones.filter((x) => x.active && x.id !== z.id && x.country === z.country), mine = zoneCities(z);
  if (!ZC.includes(z.country)) return L.zBadCountry;
  if (!(z.rate > 0)) return L.zNoRate;
  if (!mine.length) { const g = same.find((x) => !zoneCities(x).length); return g ? L.zGeneral(g.zone) : ''; }
  for (const c of mine) { const o = same.find((x) => zoneCities(x).some((y) => cityKey(y) === cityKey(c))); if (o) return L.zDup(c, o.zone); }
  return '';
}
function setShipping() {
  const L = t(), Z = SET.zones, pend = Z.filter((z) => z.active && !z.delivery_estimate).length;
  return { html: `<div class="card"><h3>${esc(L.shipPref)}</h3>${fld('sCountry', L.defCountry, sv('ship_country'), { help: L.shipOnly })}</div>
    <div class="card"><div class="hrow"><div><h3>${esc(L.zones)}</h3><p class="muted">${esc(L.zonesP)}</p></div><button class="btn" id="zAdd">+ ${esc(L.addZone)}</button></div>
    <div class="tw"><table class="zt"><thead><tr><th>${esc(L.zone)}</th><th>${esc(L.citiesT)}</th><th>${esc(L.zAmount)}</th><th>${esc(L.delivery)}</th><th>${esc(L.status)}</th><th></th></tr></thead><tbody>
    ${Z.map((z) => { const bad = z.active || !ZC.includes(z.country) ? zoneIssue(z, Z) : '', C = zoneCities(z);
      return `<tr><td><b>${esc(z.zone)}</b><br><small class="muted">${esc([L.ZC[z.country] || z.country, z.carrier].filter((x) => x && x !== '—').join(' · '))}</small></td><td>${C.length ? esc(C.join(', ')) : `<i>${esc(z.country === 'International' ? L.restIntl : L.restUk)}</i>`}</td><td>£${p2(z.rate)}</td><td>${esc(z.delivery_estimate || L.notSet)}</td><td><span class="pill ${bad ? 'pend' : z.active ? 'ok' : ''}">${esc(bad ? L.zCheck : z.active ? L.enabled : L.disabled)}</span>${bad ? `<br><small class="muted">${esc(bad)}</small>` : ''}</td><td><button class="btn sm" data-zone="${z.id}">${esc(L.edit2)}</button></td></tr>`; }).join('')}</tbody></table></div>
    <p class="muted">${esc(L.nZones(Z.length))} · ${esc(L.shipRuleT)}${pend ? ' • ' + esc(L.winPend) : ''}</p></div>`,
    bind: () => { $$('[data-zone]').forEach((b) => b.onclick = () => editZone(Z.find((z) => z.id === b.dataset.zone))); $('#zAdd').onclick = () => editZone(null); },
    save: async () => { await saveKeys({ ship_country: $('#sCountry').value.trim() }); } };
}
function editZone(z) {
  const L = t(), n = !z; z = z || { country: 'United Kingdom', zone: '', carrier: '', rate: 0, delivery_estimate: null, cities: [], active: false };
  const known = ZC.includes(z.country);
  modal(`<div class="mh"><div><h2>${esc(n ? L.addZone : L.editZoneT)}</h2><p class="muted">${esc(z.zone || L.zone)} · ${esc(L.editZoneP)}</p></div><button class="x" data-x aria-label="${esc(L.close)}">×</button></div>
    <div class="g2 tight"><label class="f"><span>${esc(L.country)}</span><select id="zCty">${known ? '' : `<option value="${esc(z.country)}" selected>${esc(z.country)} · ${esc(L.zCheck)}</option>`}${ZC.map((c) => `<option value="${c}" ${c === z.country ? 'selected' : ''}>${esc(L.ZC[c])}</option>`).join('')}</select></label>
    ${fld('zName', L.zoneName, z.zone)}${fld('zCities', L.citiesCov, (z.cities || []).join(', '), { help: L.citiesH })}${fld('zRate', L.zAmount, z.rate ? '£' + p2(z.rate) : '', { attrs: 'inputmode="decimal"', ph: L.notConf })}
    ${fld('zCar', L.carrierSvc, z.carrier)}${fld('zEst', L.estDelivery, z.delivery_estimate, { ph: L.notConf })}</div>
    ${toggle('zOn', z.active, L.enableZone)}<p class="muted">${esc(L.zoneRule)}</p><p class="err" id="zErr" role="alert"></p>
    <div class="acts"><button class="btn" data-x>${esc(L.cancel)}</button><button class="btn p" id="zSave">${esc(L.saveCh)}</button></div>`, (d, close) => {
    $('#zSave', d).onclick = async () => {
      const seen = new Set(), cities = $('#zCities', d).value.split(',').map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => { const k = cityKey(x); return k && !seen.has(k) && seen.add(k); });
      const rate = zoneRate($('#zRate', d).value), row = { country: $('#zCty', d).value, zone: $('#zName', d).value.trim(), carrier: $('#zCar', d).value.trim() || '—', rate: rate || 0,
        delivery_estimate: $('#zEst', d).value.trim() || null, cities, active: $('#zOn', d).checked };
      const zones = check(await sb.from('shipping_zones').select('*').order('sort_order'));   // another administrator may have changed them
      const bad = !row.zone ? L.zoneNeed : Number.isNaN(rate) ? L.zBadRate : row.active ? zoneIssue({ ...row, id: z.id }, zones) : '';
      if (bad) { $('#zErr', d).textContent = bad; return; }
      if (n) check(await sb.from('shipping_zones').insert({ ...row, sort_order: zones.length + 1 })); else check(await sb.from('shipping_zones').update(row).eq('id', z.id));
      close(); toast(L.saved); settingsView('shipping'); };
  });
}
function setLegal() {
  const L = t(), prep = /preparation/i.test(SET.S.terms_url?.description || '');
  return { html: `<div class="card"><div class="hrow"><div><h3>${esc(L.termsT)}</h3><p class="muted">${esc(L.termsP)}</p></div>${prep ? `<span class="pill pend">${esc(L.inPrep)}</span>` : ''}</div>
    <div class="g2 tight">${fld('lVer', L.termsVer, sv('terms_version'), { help: L.termsVerH })}<div>${fld('lUrl', L.termsUrl, sv('terms_url'), { type: 'url' })}${sv('terms_url') ? `<a class="lnk" href="${esc(sv('terms_url'))}" target="_blank" rel="noopener">${esc(L.openDoc)}</a>` : ''}</div></div></div>
    <div class="card"><h3>${esc(L.privT)}</h3>${fld('lPriv', L.privUrl, sv('privacy_url'), { type: 'url' })}</div>`,
    save: async () => { await saveKeys({ terms_version: $('#lVer').value.trim(), terms_url: $('#lUrl').value.trim(), privacy_url: $('#lPriv').value.trim() }); } };
}
function setSecurity() {
  const L = t(), r = sv('retention_days') || {}, mfa = !!sv('require_mfa');
  return { html: `<div class="card"><h3>${esc(L.admAccess)}</h3><p class="muted">${esc(L.admAccessP)}</p><div class="hrow">${toggle('sMfa', mfa, L.req2fa)}<button class="btn" id="enroll">${esc(L.enrollMfa)}</button></div><small class="muted">${esc(mfa ? L.curOn : L.curOff)}</small></div>
    <div class="card"><h3>${esc(L.retT)}</h3><p class="muted">${esc(L.retP)}</p><div class="g4 tight">${fld('rAb', L.retAb, r.abandoned, { type: 'number', attrs: 'min="1"' })}${fld('rCa', L.retCa, r.cancelled, { type: 'number', attrs: 'min="1"' })}${fld('rEq', L.retEq, r.enquiries ?? '', { type: 'number', attrs: 'min="1"', ph: L.notConf })}${fld('rAd', L.retAd, r.address_after_delivery, { type: 'number', attrs: 'min="1"' })}</div>
      ${r.enquiries == null ? `<small class="muted">${esc(L.retEqNone)}</small>` : ''}</div>
    <div class="card"><h3>${esc(L.cleanT)}</h3><p class="muted">${esc(L.cleanP)}</p><button class="btn" id="clean">${esc(L.runClean)}</button></div>`,
    bind: () => { $('#enroll').onclick = () => (DEMO ? toast(L.demoNA) : mfaGate(true)); $('#clean').onclick = cleanup; },
    save: async () => { const n = (v) => (String(v).trim() === '' ? null : Math.max(1, Math.round(Number(v))));
      await saveKeys({ require_mfa: $('#sMfa').checked, retention_days: { ...r, abandoned: n($('#rAb').value) ?? 30, cancelled: n($('#rCa').value) ?? 365, enquiries: n($('#rEq').value), address_after_delivery: n($('#rAd').value) ?? 60 } }); } };
}
function cleanup() {
  const L = t(), K = [['abandoned', L.clAb], ['cancelled', L.clCa], ['enquiries', L.clEq], ['addresses', L.clAd]];
  let res = null;
  modal(`<div class="mh"><div><h2>${esc(L.cleanRevT)}</h2><p class="muted">${esc(L.cleanRevP)}</p></div><button class="x" data-x aria-label="${esc(L.close)}">×</button></div>
    <p class="warn"><b>${esc(L.permanent)}</b> ${esc(L.permanentP)}</p><div id="clRows">${K.map(([k, n]) => `<div class="kvr"><span>${esc(n)}</span><b data-cl="${k}">${esc(L.notCalc)}</b></div>`).join('')}</div>
    <div class="acts"><button class="btn" id="clPrev">${esc(L.runPrev)}</button><button class="btn" data-x>${esc(L.cancel)}</button><button class="btn d" id="clGo" disabled>${esc(L.confClean)}</button></div>`, (d, close) => {
    $('#clPrev', d).onclick = async () => { try { res = await fn('admin-tools', { action: 'purge_preview' }); } catch { return; }
      $$('[data-cl]', d).forEach((b) => { const v = res[b.dataset.cl]; b.textContent = v == null ? L.notConfRet : String(v); }); $('#clGo', d).disabled = false; };
    $('#clGo', d).onclick = async () => { if (!res || !confirm(L.confClean + '?')) return; const r = await fn('admin-tools', { action: 'purge' }); close(); toast(Object.entries(r).map(([k, v]) => `${k}: ${v}`).join(' · ')); };
  });
}
function setBrand() {
  const L = t(), B = sv('brand_colors') || {}, keys = [['black', 'Black'], ['orange', 'Orange'], ['darkGrey', 'Dark grey'], ['lightGrey', 'Light grey']], ms = Number(sv('min_scale') ?? 0.85);
  return { html: `<div class="g2"><div class="card"><h3>${esc(L.brandCol)}</h3><p class="muted">${esc(L.brandColP)}</p>
      ${keys.map(([k, n]) => `<div class="colr"><i class="sw" style="background:${esc(B[k] || '#fff')}" id="sw_${k}"></i><span><b>${esc(L.BC[k] || n)}</b><small id="hx_${k}">${esc((B[k] || '').toUpperCase())}</small></span><label class="btn sm">${esc(L.edit2)}<input type="color" data-bc="${k}" value="${esc(B[k] || '#000000')}" class="sr"></label></div>`).join('')}</div>
    <div class="card"><h3>${esc(L.mobDisp)}</h3><p class="muted">${esc(L.mobDispP)}</p><label class="f"><span>${esc(L.minScale)}</span><div class="rng"><input type="range" id="bScale" min="0.5" max="1" step="0.05" value="${ms}"><b id="bScaleV">${ms.toFixed(2)}</b></div><small class="muted" id="bScaleP">${esc(L.pctMin(Math.round(ms * 100)))}</small></label>
      <p class="muted">${esc(L.limitsKept)}</p></div></div>`,
    bind: () => { $$('[data-bc]').forEach((i) => i.oninput = () => { $('#sw_' + i.dataset.bc).style.background = i.value; $('#hx_' + i.dataset.bc).textContent = i.value.toUpperCase(); });
      $('#bScale').oninput = (e) => { const v = Number(e.target.value); $('#bScaleV').textContent = v.toFixed(2); $('#bScaleP').textContent = L.pctMin(Math.round(v * 100)); }; },
    save: async () => { const bc = { ...B }; $$('[data-bc]').forEach((i) => { bc[i.dataset.bc] = i.value.toLowerCase(); }); await saveKeys({ brand_colors: bc, min_scale: Number($('#bScale').value) }); } };
}
function setAdvanced() {
  const L = t(), G = sv('github') || {}, tok = sv('design_tokens');
  return { html: `<div class="card"><div class="hrow"><div><h3>${esc(L.pubConf)}</h3><p class="muted">${esc(L.pubConfP)}</p></div><span class="pill pend">${esc(L.restricted)}</span></div>
      <div class="g2 tight">${fld('aBase', L.cardsBase, sv('cards_base_url'), { type: 'url' })}${fld('aOwner', t().ghT, G.owner)}${fld('aRepo', L.cardsRepo, G.cards_repo)}${fld('aBranch', L.branch, G.branch)}${fld('aHost', L.pagesHost, G.pages_host)}</div></div>
    <div class="card"><h3>${esc(L.tokT)}</h3><p class="muted">${esc(L.tokP)}</p><div class="hrow"><span><b>${esc(tok == null ? L.tokDef : L.tokOv)}</b><br><small class="muted">${esc(tok == null ? L.tokNone : L.tokSome)}</small></span><button class="btn" id="tokEdit">${esc(L.tokEdit)}</button></div>
      <label class="f" id="tokBox" hidden><span>JSON</span><textarea id="tokJ" rows="8" spellcheck="false" style="font-family:ui-monospace,monospace">${esc(tok == null ? '' : JSON.stringify(tok, null, 1))}</textarea><small class="muted">${esc(L.tokRule)}</small></label></div>`,
    bind: () => { $('#tokEdit').onclick = () => { $('#tokBox').hidden = !$('#tokBox').hidden; }; },
    save: async () => {
      let tj = null; const raw = $('#tokJ').value.trim();
      if (raw) { try { tj = JSON.parse(raw); } catch { toast(L.badJson, true); return false; } }
      await saveKeys({ cards_base_url: $('#aBase').value.trim(), github: { ...G, owner: $('#aOwner').value.trim(), cards_repo: $('#aRepo').value.trim(), branch: $('#aBranch').value.trim() || 'main', pages_host: $('#aHost').value.trim() }, ...($('#tokBox').hidden && raw === (tok == null ? '' : JSON.stringify(tok, null, 1)) ? {} : { design_tokens: tj }) });
    } };
}

// ------------------------------------------------------------ audit log (read-only history, 23 Dec 2026)
async function auditView() {
  const L = t(), rows = check(await sb.from('audit_log').select('*').order('created_at', { ascending: false }).limit(1000)) || [];
  const act = (r) => L.ACT[r.action] || (['insert', 'update', 'delete'].includes(r.action) ? L.ACTE(L.ENT[r.entity] || r.entity, L.ACTV[r.action]) : r.action);
  const ref = (r) => (r.details && r.details.ref) || (r.entity === 'orders' ? (r.entity_id || '').slice(0, 8) : r.entity_id || '—');
  const users = [...new Set(rows.map((r) => r.actor_email || 'system'))], acts = [...new Set(rows.map(act))].sort();
  await shell('audit', `${pageHead(L.audit, L.auditP)}<div class="card"><h3>${esc(L.actHist)}</h3><p class="muted">${esc(L.actHistP)}</p>
   <div class="bar"><input id="q" type="search" placeholder="${esc(L.searchAudit)}"><select id="fu" aria-label="${esc(L.who)}"><option value="">${esc(L.allUsers)}</option>${users.map((u) => `<option value="${esc(u)}">${esc(u === 'system' ? L.sysT : u)}</option>`).join('')}</select>
    <select id="fa2" aria-label="${esc(L.action)}"><option value="">${esc(L.allActions)}</option>${acts.map((a) => `<option>${esc(a)}</option>`).join('')}</select>
    <select id="fd" aria-label="${esc(L.date)}">${Object.keys(DATES).map((k) => `<option value="${k}">${esc(k ? L.lastDays(DATES[k]) : L.allDates)}</option>`).join('')}</select></div>
   <div class="tw"><table><thead><tr><th>${esc(L.dateTime)}</th><th>${esc(L.actor)}</th><th>${esc(L.action)}</th><th>${esc(L.entity)}</th><th>${esc(L.reference)}</th><th></th></tr></thead><tbody>
   ${rows.map((r, i) => `<tr data-row="" data-i="${i}" data-u="${esc(r.actor_email || 'system')}" data-a="${esc(act(r))}" data-d="${r.created_at}" data-s="${esc(JSON.stringify([act(r), ref(r), r.entity, r.actor_email]).toLowerCase())}">
     <td>${fmtDate(r.created_at)}</td><td>${esc(r.actor_email || t().sysT)}</td><td><b>${esc(act(r))}</b></td><td>${esc(L.ENT[r.entity] || r.entity)}</td>
     <td>${r.entity === 'orders' && r.entity_id ? `<a href="#/order/${esc(r.entity_id)}">${esc(ref(r))}</a>` : esc(ref(r))}</td><td class="vcol"><button class="btn sm" data-det="${i}">${esc(L.view)}</button></td></tr>`).join('')}</tbody></table></div>
   ${pager(L, L.noEvents)}<p class="muted">${esc(L.readOnly)}</p></div>`);
  listing(['#q', '#fu', '#fa2', '#fd'], (r) => r.dataset.s.includes($('#q').value.toLowerCase()) && (!$('#fu').value || r.dataset.u === $('#fu').value) && (!$('#fa2').value || r.dataset.a === $('#fa2').value) && inDays(r.dataset.d, DATES[$('#fd').value]), L.showingA);
  $$('tr[data-i]').forEach((tr) => { tr.onclick = null; tr.classList.remove('click'); });
  $$('[data-det]').forEach((b) => b.onclick = () => { const r = rows[+b.dataset.det];
    modal(`<div class="mh"><div><h2>${esc(act(r))}</h2><p class="muted">${fmtDate(r.created_at)} · ${esc(r.actor_email || t().sysT)}</p></div><button class="x" data-x aria-label="${esc(L.close)}">×</button></div>
      <dl class="kv"><dt>${esc(L.entity)}</dt><dd>${esc(L.ENT[r.entity] || r.entity)}</dd><dt>${esc(L.reference)}</dt><dd>${esc(r.entity_id || '—')}</dd></dl>
      ${r.details ? `<pre>${esc(JSON.stringify(r.details, null, 2))}</pre>` : `<p class="muted">${esc(L.noDetails)}</p>`}<div class="acts"><button class="btn" data-x>${esc(L.close)}</button></div>`); });
}

boot().catch((e) => { console.error(e); $('#app').innerHTML = `<div class="login"><p class="err">${esc(e.message)}</p></div>`; });

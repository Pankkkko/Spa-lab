
import { useEffect, useState } from 'react';
import { useMsal } from '@azure/msal-react';

import {
    obtenerClientes,
    obtenerTodosLosPedidos,
} from '../../api/adminApi';

import { obtenerProductos } from '../../api/catalogoApi';

interface EstadisticasAdmin {
    totalClientes: number;
    totalProductos: number;
    totalPedidos: number;
    pedidosPendientes: number;
}

const ESTADISTICAS_INICIALES: EstadisticasAdmin = {
    totalClientes: 0,
    totalProductos: 0,
    totalPedidos: 0,
    pedidosPendientes: 0,
};

const estilos = {
    contenedor: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: '28px',
        width: '100%',
    },
    bienvenida: {
        position: 'relative' as const,
        overflow: 'hidden',
        padding: '36px',
        borderRadius: '18px',
        background: 'linear-gradient(120deg, #0C3B45 0%, #20666B 65%, #3E9B94 100%)',
        color: '#FFFFFF',
        boxShadow: '0 8px 24px rgba(12, 59, 69, 0.16)',
    },
    bienvenidaEtiqueta: {
        display: 'inline-block',
        padding: '7px 13px',
        marginBottom: '18px',
        borderRadius: '20px',
        background: 'rgba(255, 255, 255, 0.15)',
        color: '#CFF0EA',
        fontSize: '12px',
        fontWeight: 700,
        letterSpacing: '1px',
        textTransform: 'uppercase' as const,
    },
    bienvenidaTitulo: {
        margin: '0 0 12px',
        fontSize: 'clamp(25px, 4vw, 36px)',
        fontWeight: 800,
        lineHeight: 1.2,
    },
    bienvenidaTexto: {
        maxWidth: '650px',
        margin: 0,
        color: '#D8F1EE',
        fontSize: '15px',
        lineHeight: 1.7,
    },
    bienvenidaDecoracion: {
        position: 'absolute' as const,
        right: '-35px',
        bottom: '-100px',
        width: '260px',
        height: '260px',
        border: '35px solid rgba(255,255,255,0.07)',
        borderRadius: '50%',
        pointerEvents: 'none' as const,
    },
    seccionTitulo: {
        margin: '0 0 6px',
        color: '#0C3B45',
        fontSize: '21px',
        fontWeight: 800,
    },
    seccionDescripcion: {
        margin: 0,
        color: '#71818A',
        fontSize: '14px',
    },
    estadisticasGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '18px',
    },
    tarjeta: {
        display: 'flex',
        flexDirection: 'column' as const,
        justifyContent: 'space-between',
        minHeight: '175px',
        padding: '24px',
        border: '1px solid #E4EFED',
        borderRadius: '16px',
        background: '#FFFFFF',
        boxShadow: '0 4px 15px rgba(12, 59, 69, 0.05)',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
    },
    tarjetaSuperior: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
    },
    tarjetaIcono: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '48px',
        height: '48px',
        borderRadius: '13px',
        fontSize: '23px',
        flexShrink: 0,
    },
    tarjetaEtiqueta: {
        margin: '0 0 7px',
        color: '#60747A',
        fontSize: '14px',
        fontWeight: 600,
    },
    tarjetaNumero: {
        margin: 0,
        color: '#0C3B45',
        fontSize: '35px',
        fontWeight: 800,
        lineHeight: 1.1,
    },
    tarjetaDescripcion: {
        margin: '16px 0 0',
        paddingTop: '13px',
        borderTop: '1px solid #EDF2F1',
        color: '#839398',
        fontSize: '12px',
        lineHeight: 1.5,
    },
    tarjetaPendientes: {
        borderColor: '#F0DDBF',
        background: 'linear-gradient(145deg, #FFFFFF 55%, #FFF8ED 100%)',
    },
    estado: {
        padding: '28px',
        borderRadius: '14px',
        background: '#FFFFFF',
        border: '1px solid #E4EFED',
        color: '#20666B',
        textAlign: 'center' as const,
    },
    error: {
        padding: '24px',
        borderRadius: '14px',
        background: '#FFF2F2',
        border: '1px solid #F0CACA',
        color: '#9E3434',
    },
};

interface TarjetaEstadisticaProps {
    titulo: string;
    valor: number;
    icono: string;
    descripcion: string;
    colorIcono: string;
    fondoIcono: string;
    pendientes?: boolean;
}

function TarjetaEstadistica({
    titulo,
    valor,
    icono,
    descripcion,
    colorIcono,
    fondoIcono,
    pendientes = false,
}: TarjetaEstadisticaProps) {
    return (
        <article
            style={{
                ...estilos.tarjeta,
                ...(pendientes ? estilos.tarjetaPendientes : {}),
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow =
                    '0 10px 25px rgba(12, 59, 69, 0.11)';
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow =
                    '0 4px 15px rgba(12, 59, 69, 0.05)';
            }}
        >
            <div style={estilos.tarjetaSuperior}>
                <div>
                    <p style={estilos.tarjetaEtiqueta}>{titulo}</p>
                    <p style={estilos.tarjetaNumero}>
                        {valor.toLocaleString('es-CL')}
                    </p>
                </div>

                <div
                    style={{
                        ...estilos.tarjetaIcono,
                        color: colorIcono,
                        background: fondoIcono,
                    }}
                    aria-hidden="true"
                >
                    {icono}
                </div>
            </div>

            <p style={estilos.tarjetaDescripcion}>{descripcion}</p>
        </article>
    );
}

function AdminPrincipal() {
    const { instance, accounts } = useMsal();

    const [estadisticas, setEstadisticas] = useState<EstadisticasAdmin>(
        ESTADISTICAS_INICIALES,
    );
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let componenteActivo = true;

        async function cargarEstadisticas() {
            const account = instance.getActiveAccount() ?? accounts[0];

            if (!account) {
                if (componenteActivo) {
                    setError('No se encontró una cuenta activa.');
                    setCargando(false);
                }
                return;
            }

            try {
                setCargando(true);
                setError('');

                const tamanoPagina = 20;

                const [
                    clientesResultado,
                    pedidosResultado,
                    primeraPaginaProductos,
                ] = await Promise.all([
                    obtenerClientes(instance, account),
                    obtenerTodosLosPedidos(instance, account),
                    obtenerProductos(instance, account, 0, tamanoPagina),
                ]);

                let totalProductos = primeraPaginaProductos.content.length;

                for (
                    let pagina = 1;
                    pagina < primeraPaginaProductos.totalPages;
                    pagina++
                ) {
                    const respuesta = await obtenerProductos(
                        instance,
                        account,
                        pagina,
                        tamanoPagina,
                    );

                    totalProductos += respuesta.content.length;
                }

                if (!componenteActivo) {
                    return;
                }

                setEstadisticas({
                    totalClientes: clientesResultado.length,
                    totalProductos,
                    totalPedidos: pedidosResultado.length,
                    pedidosPendientes: pedidosResultado.filter(
                        (pedido) => pedido.estado.toUpperCase() === 'CREADO',
                    ).length,
                });
            } catch (err) {
                console.error(
                    'Error al cargar las estadísticas administrativas:',
                    err,
                );

                if (componenteActivo) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : 'No se pudieron cargar las estadísticas.',
                    );
                }
            } finally {
                if (componenteActivo) {
                    setCargando(false);
                }
            }
        }

        void cargarEstadisticas();

        return () => {
            componenteActivo = false;
        };
    }, [instance, accounts]);

    if (cargando) {
        return (
            <section style={estilos.contenedor}>
                <div style={estilos.bienvenida}>
                    <span style={estilos.bienvenidaEtiqueta}>
                        PEDIDOS360 · ADMINISTRACIÓN
                    </span>
                    <h1 style={estilos.bienvenidaTitulo}>
                        Bienvenido al panel de administración
                    </h1>
                    <p style={estilos.bienvenidaTexto}>
                        Estamos preparando el resumen de tu plataforma.
                    </p>
                    <div style={estilos.bienvenidaDecoracion} />
                </div>

                <div style={estilos.estado} role="status">
                    <p>⏳ Cargando las estadísticas de Pedidos360...</p>
                </div>
            </section>
        );
    }

    if (error) {
        return (
            <section style={estilos.contenedor}>
                <div style={estilos.bienvenida}>
                    <span style={estilos.bienvenidaEtiqueta}>
                        PEDIDOS360 · ADMINISTRACIÓN
                    </span>
                    <h1 style={estilos.bienvenidaTitulo}>
                        Bienvenido al panel de administración
                    </h1>
                    <p style={estilos.bienvenidaTexto}>
                        Desde aquí puedes consultar el estado general de la
                        plataforma y supervisar sus principales indicadores.
                    </p>
                    <div style={estilos.bienvenidaDecoracion} />
                </div>

                <div style={estilos.error} role="alert">
                    <strong>No se pudieron cargar las estadísticas.</strong>
                    <p>{error}</p>
                </div>
            </section>
        );
    }

    return (
        <section style={estilos.contenedor}>
            <div style={estilos.bienvenida}>
                <span style={estilos.bienvenidaEtiqueta}>
                    PEDIDOS360 · ADMINISTRACIÓN
                </span>

                <h1 style={estilos.bienvenidaTitulo}>
                    Bienvenido al panel de administración
                </h1>

                <p style={estilos.bienvenidaTexto}>
                    Gestiona y supervisa tu plataforma desde un solo lugar.
                    Aquí encontrarás un resumen de clientes, productos y
                    pedidos registrados, junto con los indicadores principales
                    de actividad.
                </p>

                <div style={estilos.bienvenidaDecoracion} />
            </div>

            <div>
                <h2 style={estilos.seccionTitulo}>
                    Resumen general
                </h2>
                <p style={estilos.seccionDescripcion}>
                    Una vista rápida del estado actual de Pedidos360.
                </p>
            </div>

            <div style={estilos.estadisticasGrid}>
                <TarjetaEstadistica
                    titulo="Clientes registrados"
                    valor={estadisticas.totalClientes}
                    icono="👥"
                    descripcion="Total de clientes registrados en la plataforma."
                    colorIcono="#20666B"
                    fondoIcono="#DDF2EF"
                />

                <TarjetaEstadistica
                    titulo="Productos disponibles"
                    valor={estadisticas.totalProductos}
                    icono="📦"
                    descripcion="Productos registrados en el catálogo."
                    colorIcono="#3E789B"
                    fondoIcono="#E2EFF8"
                />

                <TarjetaEstadistica
                    titulo="Pedidos registrados"
                    valor={estadisticas.totalPedidos}
                    icono="🛒"
                    descripcion="Total de pedidos registrados en el sistema."
                    colorIcono="#8D79AE"
                    fondoIcono="#EEE9F7"
                />

                <TarjetaEstadistica
                    titulo="Pedidos pendientes"
                    valor={estadisticas.pedidosPendientes}
                    icono="⏳"
                    descripcion="Pedidos que todavía se encuentran en estado CREADO."
                    colorIcono="#B77932"
                    fondoIcono="#FFF0D9"
                    pendientes
                />
            </div>
        </section>
    );
}

export default AdminPrincipal;

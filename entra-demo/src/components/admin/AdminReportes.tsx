
import { useEffect, useState } from 'react';
import { useMsal } from '@azure/msal-react';

import {
    obtenerKpis,
    obtenerVentasPorHora,
    obtenerProductosTop,
    obtenerPedidosPorEstado,
    obtenerTiemposEntrega,
} from '../../api/reportApi';

import type {
    KpiResponse,
    VentaPorHoraResponse,
    ProductoTopResponse,
    PedidoEstadoResponse,
    TiempoEntregaResponse,
} from '../../api/reportApi';

import '../../styles/admin.css';

function formatearMoneda(valor: number): string {
    return `$${valor.toLocaleString('es-CL')}`;
}

function formatearMinutos(valor: number): string {
    return `${valor.toLocaleString('es-CL', {
        maximumFractionDigits: 1,
    })} min`;
}

const COLORES_ESTADOS = [
    '#20666B',
    '#3E9B94',
    '#88C9C4',
    '#E0A458',
    '#D47777',
    '#6685B5',
    '#8D79AE',
];

function formatearEje(valor: number): string {
    if (valor >= 1000000) {
        return `$${(valor / 1000000).toLocaleString('es-CL', {
            maximumFractionDigits: 1,
        })} M`;
    }

    if (valor >= 1000) {
        return `$${(valor / 1000).toLocaleString('es-CL', {
            maximumFractionDigits: 1,
        })} mil`;
    }

    return formatearMoneda(valor);
}

// ======================================================
// GRÁFICO DE BARRAS: VENTAS POR HORA
// ======================================================

interface GraficoVentasProps {
    datos: VentaPorHoraResponse[];
}

function GraficoVentas({ datos }: GraficoVentasProps) {
    const ancho = 760;
    const alto = 310;

    const margenIzquierdo = 90;
    const margenDerecho = 20;
    const margenSuperior = 35;
    const margenInferior = 65;

    const anchoGrafico = ancho - margenIzquierdo - margenDerecho;
    const altoGrafico = alto - margenSuperior - margenInferior;

    const maximo = Math.max(
        1,
        ...datos.map((item) => item.montoTotal),
    );

    const maximoRedondeado = Math.ceil(maximo / 4) * 4 || 4;
    const intervalo = maximoRedondeado / 4;

    const espacio = anchoGrafico / datos.length;
    const anchoBarra = Math.min(38, espacio * 0.58);

    return (
        <div
            style={{
                width: '100%',
                overflowX: datos.length > 14 ? 'auto' : 'hidden',
            }}
        >
            <svg
                viewBox={`0 0 ${ancho} ${alto}`}
                role="img"
                aria-label="Gráfico de barras de ventas por hora"
                style={{
                    display: 'block',
                    width: datos.length > 14 ? '900px' : '100%',
                    minWidth: datos.length > 14 ? '900px' : '0',
                    height: 'auto',
                }}
            >
                {Array.from({ length: 5 }, (_, index) => {
                    const valor = maximoRedondeado - intervalo * index;
                    const y =
                        margenSuperior +
                        (altoGrafico / 4) * index;

                    return (
                        <g key={index}>
                            <line
                                x1={margenIzquierdo}
                                y1={y}
                                x2={ancho - margenDerecho}
                                y2={y}
                                stroke="#DCE8E7"
                                strokeWidth="1"
                                strokeDasharray="4 4"
                            />

                            <text
                                x={margenIzquierdo - 12}
                                y={y + 4}
                                textAnchor="end"
                                fill="#66817F"
                                fontSize="11"
                            >
                                {formatearEje(valor)}
                            </text>
                        </g>
                    );
                })}

                {datos.map((venta, index) => {
                    const altura =
                        (venta.montoTotal / maximoRedondeado) *
                        altoGrafico;

                    const x =
                        margenIzquierdo +
                        espacio * index +
                        (espacio - anchoBarra) / 2;

                    const y =
                        margenSuperior +
                        altoGrafico -
                        altura;

                    return (
                        <g key={`${venta.hora}-${index}`}>
                            <title>
                                {venta.hora}: {formatearMoneda(venta.montoTotal)}
                                {' | '}
                                {venta.cantidadPedidos} pedidos
                            </title>

                            <rect
                                x={x}
                                y={y}
                                width={anchoBarra}
                                height={Math.max(0, altura)}
                                rx="5"
                                fill="#3E9B94"
                            />

                            <text
                                x={x + anchoBarra / 2}
                                y={Math.max(margenSuperior - 5, y - 9)}
                                textAnchor="middle"
                                fill="#20666B"
                                fontSize="10"
                                fontWeight="600"
                            >
                                {venta.cantidadPedidos}
                            </text>

                            <text
                                x={x + anchoBarra / 2}
                                y={alto - margenInferior + 22}
                                textAnchor="middle"
                                fill="#52706D"
                                fontSize="11"
                            >
                                {venta.hora}
                            </text>
                        </g>
                    );
                })}

                <text
                    x={margenIzquierdo + anchoGrafico / 2}
                    y={alto - 10}
                    textAnchor="middle"
                    fill="#66817F"
                    fontSize="11"
                >
                    Hora del día
                </text>
            </svg>
        </div>
    );
}

// ======================================================
// GRÁFICO CIRCULAR: PEDIDOS POR ESTADO
// ======================================================

interface GraficoEstadosProps {
    datos: PedidoEstadoResponse[];
    total: number;
}

function GraficoEstados({ datos, total }: GraficoEstadosProps) {
    const radio = 72;
    const circunferencia = 2 * Math.PI * radio;

    let desplazamientoAcumulado = 0;

    return (
        <div
            style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                alignItems: 'center',
                gap: '28px',
                padding: '12px 0',
            }}
        >
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'center',
                }}
            >
                <svg
                    viewBox="0 0 200 200"
                    role="img"
                    aria-label="Gráfico circular de distribución de pedidos por estado"
                    style={{
                        width: '100%',
                        maxWidth: '230px',
                        height: 'auto',
                    }}
                >
                    <circle
                        cx="100"
                        cy="100"
                        r={radio}
                        fill="none"
                        stroke="#E4EEEE"
                        strokeWidth="28"
                    />

                    {datos.map((item, index) => {
                        const proporcion =
                            total > 0 ? item.cantidad / total : 0;

                        const longitud =
                            proporcion * circunferencia;

                        const desplazamiento =
                            desplazamientoAcumulado;

                        desplazamientoAcumulado += longitud;

                        if (longitud <= 0) {
                            return null;
                        }

                        return (
                            <circle
                                key={item.estado}
                                cx="100"
                                cy="100"
                                r={radio}
                                fill="none"
                                stroke={
                                    COLORES_ESTADOS[
                                        index % COLORES_ESTADOS.length
                                    ]
                                }
                                strokeWidth="28"
                                strokeDasharray={`${longitud} ${circunferencia - longitud}`}
                                strokeDashoffset={-desplazamiento}
                                transform="rotate(-90 100 100)"
                            >
                                <title>
                                    {item.estado}: {item.cantidad} pedidos
                                </title>
                            </circle>
                        );
                    })}

                    <text
                        x="100"
                        y="94"
                        textAnchor="middle"
                        fill="#20666B"
                        fontSize="27"
                        fontWeight="700"
                    >
                        {total}
                    </text>

                    <text
                        x="100"
                        y="116"
                        textAnchor="middle"
                        fill="#66817F"
                        fontSize="11"
                    >
                        Pedidos
                    </text>
                </svg>
            </div>

            <div
                style={{
                    display: 'grid',
                    gap: '14px',
                }}
            >
                {datos.map((item, index) => {
                    const porcentaje =
                        total > 0
                            ? (item.cantidad / total) * 100
                            : 0;

                    return (
                        <div
                            key={item.estado}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '12px',
                            }}
                        >
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '9px',
                                    minWidth: 0,
                                }}
                            >
                                <span
                                    style={{
                                        width: '12px',
                                        height: '12px',
                                        minWidth: '12px',
                                        borderRadius: '3px',
                                        background:
                                            COLORES_ESTADOS[
                                                index % COLORES_ESTADOS.length
                                            ],
                                    }}
                                />

                                <strong
                                    style={{
                                        fontSize: '14px',
                                        overflowWrap: 'anywhere',
                                    }}
                                >
                                    {item.estado}
                                </strong>
                            </div>

                            <span
                                style={{
                                    fontSize: '13px',
                                    color: '#52706D',
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                {item.cantidad} ({porcentaje.toFixed(1)}%)
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ======================================================
// COMPONENTE PRINCIPAL
// ======================================================

function AdminReportes() {
    const { instance, accounts } = useMsal();

    const [kpis, setKpis] = useState<KpiResponse | null>(null);

    const [ventasPorHora, setVentasPorHora] = useState<
        VentaPorHoraResponse[]
    >([]);

    const [productosTop, setProductosTop] = useState<
        ProductoTopResponse[]
    >([]);

    const [pedidosPorEstado, setPedidosPorEstado] = useState<
        PedidoEstadoResponse[]
    >([]);

    const [tiemposEntrega, setTiemposEntrega] =
        useState<TiempoEntregaResponse | null>(null);

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [intentoCarga, setIntentoCarga] = useState(0);

    useEffect(() => {
        let componenteActivo = true;

        async function cargarReportes() {
            const account = instance.getActiveAccount() ?? accounts[0];

            if (!account) {
                setError('No se encontró una cuenta activa.');
                setCargando(false);
                return;
            }

            try {
                setCargando(true);
                setError('');

                const [
                    kpisResultado,
                    ventasResultado,
                    productosResultado,
                    estadosResultado,
                    tiemposResultado,
                ] = await Promise.all([
                    obtenerKpis(instance, account),
                    obtenerVentasPorHora(instance, account),
                    obtenerProductosTop(instance, account),
                    obtenerPedidosPorEstado(instance, account),
                    obtenerTiemposEntrega(instance, account),
                ]);

                if (!componenteActivo) {
                    return;
                }

                setKpis(kpisResultado);
                setVentasPorHora(ventasResultado);
                setProductosTop(productosResultado);
                setPedidosPorEstado(estadosResultado);
                setTiemposEntrega(tiemposResultado);
            } catch (err) {
                console.error('Error al cargar los reportes:', err);

                if (componenteActivo) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : 'No se pudieron cargar los reportes.',
                    );
                }
            } finally {
                if (componenteActivo) {
                    setCargando(false);
                }
            }
        }

        void cargarReportes();

        return () => {
            componenteActivo = false;
        };
    }, [instance, accounts, intentoCarga]);

    if (cargando) {
        return (
            <section className="admin-message">
                <p>Cargando reportes y estadísticas...</p>
            </section>
        );
    }

    if (error) {
        return (
            <section className="admin-error" role="alert">
                <strong>No se pudieron cargar los reportes.</strong>
                <p>{error}</p>

                <button
                    className="admin-secondary-button"
                    type="button"
                    onClick={() => setIntentoCarga((actual) => actual + 1)}
                >
                    Reintentar
                </button>
            </section>
        );
    }

    if (!kpis || !tiemposEntrega) {
        return (
            <section className="admin-message">
                <p>No hay información de reportes disponible.</p>
            </section>
        );
    }

    const totalPedidosEstados = pedidosPorEstado.reduce(
        (total, item) => total + item.cantidad,
        0,
    );

    return (
        <section className="admin-section">
            <div className="section-heading">
                <div>
                    <span>Analítica</span>
                    <h2>Reportes y estadísticas</h2>
                    <p>
                        Resumen del rendimiento y actividad de Pedidos360.
                    </p>
                </div>

                <button
                    className="admin-secondary-button"
                    type="button"
                    onClick={() => setIntentoCarga((actual) => actual + 1)}
                >
                    Actualizar datos
                </button>
            </div>

            {/* INDICADORES PRINCIPALES */}

            <div className="admin-summary">
                <article className="summary-card">
                    <span>Total de pedidos</span>
                    <strong>{kpis.totalPedidos}</strong>
                </article>

                <article className="summary-card">
                    <span>Pedidos activos</span>
                    <strong>{kpis.pedidosActivos}</strong>
                </article>

                <article className="summary-card">
                    <span>Pedidos entregados</span>
                    <strong>{kpis.pedidosEntregados}</strong>
                </article>

                <article className="summary-card">
                    <span>Pedidos cancelados</span>
                    <strong>{kpis.pedidosCancelados}</strong>
                </article>

                <article className="summary-card">
                    <span>Ventas totales</span>
                    <strong>{formatearMoneda(kpis.ventasTotales)}</strong>
                </article>

                <article className="summary-card">
                    <span>Tiempo promedio de entrega</span>
                    <strong>
                        {formatearMinutos(
                            kpis.tiempoPromedioEntregaMinutos,
                        )}
                    </strong>
                </article>
            </div>

            {/* VENTAS POR HORA */}

            <section className="admin-section">
                <div className="section-heading">
                    <div>
                        <span>Actividad comercial</span>
                        <h2>Ventas por hora</h2>
                        <p>
                            Monto vendido en cada hora. Las cifras sobre
                            las barras indican la cantidad de pedidos.
                        </p>
                    </div>
                </div>

                {ventasPorHora.length === 0 ? (
                    <p className="empty-message">
                        No hay información de ventas por hora.
                    </p>
                ) : (
                    <div className="clients-table-wrapper">
                        <GraficoVentas datos={ventasPorHora} />
                    </div>
                )}
            </section>

            {/* PRODUCTOS MÁS VENDIDOS */}

            <section className="admin-section">
                <div className="section-heading">
                    <div>
                        <span>Rendimiento del catálogo</span>
                        <h2>Productos más vendidos</h2>
                        <p>
                            Productos ordenados según sus unidades vendidas.
                        </p>
                    </div>
                </div>

                {productosTop.length === 0 ? (
                    <p className="empty-message">
                        No hay información de productos vendidos.
                    </p>
                ) : (
                    <div className="clients-table-wrapper">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>Producto</th>
                                    <th>Unidades vendidas</th>
                                    <th>Monto total</th>
                                    <th>Fecha de venta</th>
                                </tr>
                            </thead>

                            <tbody>
                                {productosTop.map((producto) => (
                                    <tr key={producto.productoKey}>
                                        <td className="table-primary">
                                            {producto.productoNombre}
                                        </td>

                                        <td>
                                            <strong>
                                                {producto.unidadesVendidas}
                                            </strong>
                                        </td>

                                        <td>
                                            {formatearMoneda(
                                                producto.montoTotal,
                                            )}
                                        </td>

                                        <td>{producto.fechaVenta}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* PEDIDOS POR ESTADO */}

            <section className="admin-section">
                <div className="section-heading">
                    <div>
                        <span>Estado operacional</span>
                        <h2>Pedidos por estado</h2>
                        <p>
                            Distribución porcentual de pedidos según su
                            etapa de procesamiento.
                        </p>
                    </div>
                </div>

                {pedidosPorEstado.length === 0 ? (
                    <p className="empty-message">
                        No hay información de estados disponible.
                    </p>
                ) : (
                    <div className="clients-table-wrapper">
                        <GraficoEstados
                            datos={pedidosPorEstado}
                            total={totalPedidosEstados}
                        />
                    </div>
                )}
            </section>

            {/* TIEMPOS DE ENTREGA */}

            <section className="admin-section">
                <div className="section-heading">
                    <div>
                        <span>Logística</span>
                        <h2>Tiempos de entrega</h2>
                        <p>
                            Indicadores de duración de los pedidos entregados.
                        </p>
                    </div>
                </div>

                <div className="admin-summary">
                    <article className="summary-card">
                        <span>Pedidos entregados</span>
                        <strong>{tiemposEntrega.pedidosEntregados}</strong>
                    </article>

                    <article className="summary-card">
                        <span>Promedio</span>
                        <strong>
                            {formatearMinutos(
                                tiemposEntrega.promedioMinutos,
                            )}
                        </strong>
                    </article>

                    <article className="summary-card">
                        <span>Entrega más rápida</span>
                        <strong>
                            {formatearMinutos(tiemposEntrega.minimoMinutos)}
                        </strong>
                    </article>

                    <article className="summary-card">
                        <span>Entrega más lenta</span>
                        <strong>
                            {formatearMinutos(tiemposEntrega.maximoMinutos)}
                        </strong>
                    </article>
                </div>
            </section>
        </section>
    );
}

export default AdminReportes;

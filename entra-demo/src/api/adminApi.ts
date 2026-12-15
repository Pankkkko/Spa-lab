import type {
    AccountInfo,
    IPublicClientApplication,
} from '@azure/msal-browser';

import { obtenerToken } from '../token';

const BFF_BASE_URL = 'http://54.160.216.3:8080/api' 
//const BFF_BASE_URL = 'http://54.80.126.170:8080/api' 
//const BFF_BASE_URL = 'https://v9okws1wjb.execute-api.us-east-1.amazonaws.com/v1/api';

export interface Cliente {
    id: number;
    nombre: string;
    email: string;
    telefono: string;
}

export interface PedidoDetalle {
    producto: string;
    cantidad: number;
    precioUnitario: number;
    subtotal: number;
}

export const ESTADOS_PEDIDO = [
    'CREADO',
    'ACEPTADO',
    'EN_PREPARACION',
    'DESPACHADO',
    'ENTREGADO',
    'CANCELADO',
] as const;

export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];

export interface Pedido {
    id: number;
    clienteId: number;
    clienteNombre: string;
    estado: EstadoPedido;
    fecha: string;
    total: number;
    detalles: PedidoDetalle[];
}

export async function obtenerClientes(
    instance: IPublicClientApplication,
    account: AccountInfo,
): Promise<Cliente[]> {
    const result = await obtenerToken(instance, account);

    if (!result.accessToken) {
        throw new Error('No se obtuvo access token');
    }

    const response = await fetch(
        `${BFF_BASE_URL}/clientes`,
        {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${result.accessToken}`,
                'Content-Type': 'application/json',
            },
        },
    );

    const body = await response.text();

    if (!response.ok) {
        throw new Error(
            `Error al obtener clientes desde el BFF. HTTP ${response.status}: ${body}`,
        );
    }

    return JSON.parse(body) as Cliente[];
}

export async function obtenerTodosLosPedidos(
    instance: IPublicClientApplication,
    account: AccountInfo,
): Promise<Pedido[]> {
    const result = await obtenerToken(instance, account);

    if (!result.accessToken) {
        throw new Error('No se obtuvo access token');
    }

    const response = await fetch(
        `${BFF_BASE_URL}/pedidos`,
        {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${result.accessToken}`,
                'Content-Type': 'application/json',
            },
        },
    );

    const body = await response.text();

    if (!response.ok) {
        throw new Error(
            `Error al obtener todos los pedidos desde el BFF. HTTP ${response.status}: ${body}`,
        );
    }

    return JSON.parse(body) as Pedido[];
}

export async function cambiarEstadoPedido(
    instance: IPublicClientApplication,
    account: AccountInfo,
    pedidoId: number,
    estado: EstadoPedido,
): Promise<Pedido> {
    const result = await obtenerToken(instance, account);

    if (!result.accessToken) {
        throw new Error('No se obtuvo access token');
    }

    const response = await fetch(
        `${BFF_BASE_URL}/pedidos/${pedidoId}/status`,
        {
            method: 'PUT',
            headers: {
                Authorization: `Bearer ${result.accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status: estado }),
        },
    );

    const body = await response.text();

    if (!response.ok) {
        throw new Error(
            `Error al actualizar el estado del pedido. HTTP ${response.status}: ${body}`,
        );
    }

    return JSON.parse(body) as Pedido;
}

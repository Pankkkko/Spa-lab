import type {
AccountInfo,
IPublicClientApplication,
} from '@azure/msal-browser';

import { obtenerToken } from '../token';

const BFF_BASE_URL = 'http://54.160.216.3:8080/api'  
//const BFF_BASE_URL = 'http://54.80.126.170:8080/api' 
//const BFF_BASE_URL = 'https://v9okws1wjb.execute-api.us-east-1.amazonaws.com/v1/api';

export interface PedidoDetalle {
producto: string;
cantidad: number;
precioUnitario: number;
subtotal: number;
}

export interface Pedido {
id: number;
clienteId: number;
clienteNombre: string;
estado: string;
fecha: string;
total: number;
detalles: PedidoDetalle[];
}

export async function obtenerPedidos(
instance: IPublicClientApplication,
account: AccountInfo,
clienteId: number,
): Promise<Pedido[]> {
const result = await obtenerToken(instance, account);
console.log('Cuenta:', account.username);
console.log('Token:', result.accessToken);

if (!result.accessToken) {
    throw new Error('No se obtuvo access token');
}

const response = await fetch(
    `${BFF_BASE_URL}/pedidos/cliente/${clienteId}`,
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
        `Error al obtener pedidos desde el BFF. HTTP ${response.status}: ${body}`,
    );
}

return JSON.parse(body) as Pedido[];


}

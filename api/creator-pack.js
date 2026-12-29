import {shop} from '../venta/pack.mjs';

export default {fetch: request => shop(request, process.env)};

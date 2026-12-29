import {webhook} from '../venta/pack.mjs';

export default {fetch: request => webhook(request, process.env)};

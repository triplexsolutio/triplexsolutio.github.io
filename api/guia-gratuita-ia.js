import {readFile} from 'node:fs/promises';
import {handle} from '../guia/envio.mjs';
import {reserveBlob} from '../guia/blob.mjs';
import {preview} from '../guia/muestra.mjs';

export default {
  async fetch(request) {
    const env = {
      ...process.env,
      preview,
      GUIDE_DB: process.env.BLOB_READ_WRITE_TOKEN ? {reserve: reserveBlob} : null,
      ASSETS: {fetch: async () => new Response(await readFile('muestras/guia-ia.pdf'))}
    };
    return handle({request, env});
  }
};

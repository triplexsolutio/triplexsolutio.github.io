// Pages Functions uses Wrangler 3, which cannot parse JSON import attributes.
// Static require calls let both its bundler and Node read the same source files.
module.exports = {
  higgsfield: require('../content/aula.json').higgsfield,
  windsor: require('../content/aula.json').windsor,
  comunes: require('../content/comunes.json'),
  guia: require('../content/guia.json'),
  emails: require('../content/emails.json')
};

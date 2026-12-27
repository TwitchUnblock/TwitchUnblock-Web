// Configuration de l'app TV, lue par api.js du site au démarrage (mêmes clés
// que public/config.js). Rien d'autre : le Worker officiel, ses secours et
// le relais vidéo sont ceux du site.
// twitchClientId : le client public de l'iPhone, de l'Apple TV et d'Android,
// le seul qui permet la connexion par code (auth.js) ; Helix exige ce même
// client avec ses jetons.
// Sur le site (/tv/), la config du site est déjà là : son Worker reste, seul
// le client change, avec son jeton à part : Helix refuse celui d'un autre client.
window.TU_CONFIG = Object.assign({}, window.TU_CONFIG, {
  twitchClientId: '1e68ku2ehgzy5cy0di3xvfy82sxpf6',
}, /^https?:$/.test(location.protocol) ? { tokenKey: 'tu_tv_token' } : {})

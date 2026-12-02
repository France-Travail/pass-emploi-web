// Refus définitif du refresh (refresh token expiré ou révoqué) : le conseiller est déconnecté.
export const RefreshAccessTokenError = 'RefreshAccessTokenError'

// Refus temporaire (429, erreur serveur, réseau) : la session est gardée et le refresh
// est retenté à la requête suivante.
export const RefreshTemporairementImpossible = 'RefreshTemporairementImpossible'

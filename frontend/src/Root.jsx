import { Auth0Provider } from '@auth0/auth0-react'
import App from './App.jsx'

const domain = import.meta.env.VITE_AUTH0_DOMAIN
const clientId = import.meta.env.VITE_AUTH0_CLIENT_ID

export default function Root() {
  const authConfigured = Boolean(
    domain &&
    domain !== 'your-tenant.us.auth0.com' &&
    clientId &&
    clientId !== 'your_client_id_here'
  )

  if (!authConfigured) {
    console.warn('Auth0 credentials not configured. Running in demo mode.')
    return <App authConfigured={false} />
  }

  return (
    <Auth0Provider
      domain={domain}
      clientId={clientId}
      authorizationParams={{
        redirect_uri: window.location.origin,
        screen_hint: 'login',
      }}
    >
      <App authConfigured={true} />
    </Auth0Provider>
  )
}

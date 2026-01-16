import { createClient } from '../../../../lib/supabase/server';
import { cookies } from 'next/headers';

// Force dynamic rendering - admin pages require authentication
export const dynamic = 'force-dynamic'

export default async function AuthDebugPage() {
  const supabase = await createClient();
  const cookieStore = await cookies();
  
  // Get user
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  
  // Get session
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  
  // Get all cookies
  const allCookies = cookieStore.getAll();
  const authCookies = allCookies.filter(c => 
    c.name.includes('supabase') || c.name.includes('sb-')
  );

  return (
    <div style={{ padding: '2rem', fontFamily: 'monospace' }}>
      <h1 style={{ marginBottom: '2rem' }}>Authentication Debug</h1>
      
      <div style={{ marginBottom: '2rem', padding: '1rem', background: '#f5f5f5', borderRadius: '8px' }}>
        <h2>User Status:</h2>
        <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
          {JSON.stringify({ 
            user: user ? {
              id: user.id,
              email: user.email,
              created_at: user.created_at,
              last_sign_in_at: user.last_sign_in_at
            } : null,
            userError: userError?.message 
          }, null, 2)}
        </pre>
      </div>

      <div style={{ marginBottom: '2rem', padding: '1rem', background: '#f5f5f5', borderRadius: '8px' }}>
        <h2>Session Status:</h2>
        <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
          {JSON.stringify({ 
            hasSession: !!session,
            expiresAt: session?.expires_at,
            sessionError: sessionError?.message 
          }, null, 2)}
        </pre>
      </div>

      <div style={{ marginBottom: '2rem', padding: '1rem', background: '#f5f5f5', borderRadius: '8px' }}>
        <h2>Auth Cookies:</h2>
        <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
          {JSON.stringify(authCookies.map(c => ({
            name: c.name,
            hasValue: !!c.value,
            valueLength: c.value.length
          })), null, 2)}
        </pre>
      </div>

      <div style={{ marginBottom: '2rem', padding: '1rem', background: user ? '#d1fae5' : '#fee2e2', borderRadius: '8px' }}>
        <h2>Status:</h2>
        {user ? (
          <div>
            <p style={{ color: '#065f46', fontWeight: 'bold' }}>✅ You are logged in as: {user.email}</p>
            <p>Now check if this email exists in the admin_users table.</p>
          </div>
        ) : (
          <div>
            <p style={{ color: '#991b1b', fontWeight: 'bold' }}>❌ You are NOT logged in</p>
            <p>Go to <a href="/admin/login" style={{ color: '#3b82f6' }}>/admin/login</a> and use the magic link</p>
          </div>
        )}
      </div>

      <div style={{ marginTop: '2rem' }}>
        <a href="/admin/settings" style={{ 
          padding: '0.75rem 1.5rem',
          background: '#3b82f6',
          color: 'white',
          textDecoration: 'none',
          borderRadius: '6px',
          display: 'inline-block'
        }}>
          Back to Settings
        </a>
      </div>
    </div>
  );
}


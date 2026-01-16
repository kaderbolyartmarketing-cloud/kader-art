import { createClient } from '../../../lib/supabase/server'
import { getCurrentAdmin } from '../../../lib/auth/admin'

// Force dynamic rendering - admin pages should not be statically generated
export const dynamic = 'force-dynamic'

export default async function DebugPage() {
  const supabase = await createClient()
  
  // Get auth user
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  
  // Get admin user
  const admin = await getCurrentAdmin()
  
  // Get all admin users
  const { data: allAdmins, error: adminError } = await supabase
    .from('admin_users')
    .select('*')

  return (
    <div style={{ padding: '20px', fontFamily: 'monospace' }}>
      <h1>🔍 Admin Debug Page</h1>
      
      <div style={{ marginBottom: '20px' }}>
        <h2>Auth User:</h2>
        <pre>{JSON.stringify({ user: user?.email, authError }, null, 2)}</pre>
      </div>
      
      <div style={{ marginBottom: '20px' }}>
        <h2>Admin User:</h2>
        <pre>{JSON.stringify({ admin, isAdmin: !!admin }, null, 2)}</pre>
      </div>
      
      <div style={{ marginBottom: '20px' }}>
        <h2>All Admin Users:</h2>
        <pre>{JSON.stringify({ allAdmins, adminError }, null, 2)}</pre>
      </div>
      
      <div style={{ marginBottom: '20px' }}>
        <h2>Email Comparison:</h2>
        <p>Auth Email: <strong>{user?.email || 'No email'}</strong></p>
        <p>Admin Emails: <strong>{allAdmins?.map(a => a.email).join(', ') || 'No admins'}</strong></p>
        <p>Match: <strong>{user?.email && allAdmins?.some(a => a.email === user.email) ? 'YES' : 'NO'}</strong></p>
      </div>
    </div>
  )
}

import { HelpCenterClient } from './help-center-client'

export const metadata = {
  title: 'Help - Admin Dashboard',
  description: 'Help Center and knowledge base for the Kader Boly Art admin dashboard.',
}

// Force dynamic rendering - admin pages require authentication
export const dynamic = 'force-dynamic'

export default function AdminHelpPage() {
  return <HelpCenterClient />
}

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireSuperAdmin } from '@/lib/auth/admin'
import { createServiceClient } from '@/lib/supabase/service'

const bodySchema = z.object({
  email: z.string().trim().email(),
  display_name: z.string().trim().min(1),
  role_id: z.string().uuid(),
  send_magic_link: z.boolean().optional().default(true),
})

function appOrigin(request: NextRequest): string {
  const forwardedHost = request.headers.get('x-forwarded-host')
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https'
  if (forwardedHost) return `${forwardedProto}://${forwardedHost}`
  return new URL(request.url).origin
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSuperAdmin()
    const body = bodySchema.parse(await request.json())
    const email = body.email.trim().toLowerCase()
    const service = createServiceClient()

    const { data: role, error: roleError } = await service
      .from('admin_roles')
      .select('id, slug, name')
      .eq('id', body.role_id)
      .single()

    if (roleError || !role) {
      return NextResponse.json({ error: 'Invalid role selected' }, { status: 400 })
    }

    const legacyRole = role.slug === 'super_admin' ? 'super_admin' : 'admin'

    const { data: adminRow, error: insertError } = await service
      .from('admin_users')
      .insert({
        email,
        display_name: body.display_name.trim(),
        role: legacyRole,
        role_id: role.id,
        created_by: session.user.id,
      })
      .select(
        `
        id,
        email,
        display_name,
        role,
        role_id,
        auth_user_id,
        created_at,
        updated_at,
        last_login,
        created_by,
        notification_email,
        receive_sales_emails,
        admin_roles (
          id,
          slug,
          name,
          description,
          page_keys,
          is_system
        )
      `
      )
      .single()

    if (insertError) {
      const message =
        insertError.code === '23505'
          ? 'An admin user with this email already exists.'
          : insertError.message
      return NextResponse.json({ error: message }, { status: 400 })
    }

    let authLinked = false
    let inviteSent = false
    let inviteMessage = 'User added to admin_users. They can sign in with a magic link from the login page.'

    if (body.send_magic_link) {
      const origin = appOrigin(request)
      const redirectTo = `${origin}/api/auth/callback?next=/admin`

      const { data: listData } = await service.auth.admin.listUsers({ page: 1, perPage: 1000 })
      const existingAuthUser = listData.users.find(
        (u) => u.email?.toLowerCase() === email
      )

      if (existingAuthUser) {
        await service
          .from('admin_users')
          .update({ auth_user_id: existingAuthUser.id })
          .eq('id', adminRow.id)
        authLinked = true

        const { error: linkError } = await service.auth.admin.generateLink({
          type: 'magiclink',
          email,
          options: { redirectTo },
        })

        if (!linkError) {
          inviteSent = true
          inviteMessage =
            'User linked to existing Supabase Auth account. A magic link email was triggered — they can also use Send Magic Link on the login page.'
        }
      } else {
        const { data: inviteData, error: inviteError } = await service.auth.admin.inviteUserByEmail(
          email,
          {
            data: { display_name: body.display_name.trim() },
            redirectTo,
          }
        )

        if (inviteError) {
          const { data: linkData, error: linkError } = await service.auth.admin.generateLink({
            type: 'magiclink',
            email,
            options: { redirectTo },
          })

          if (!linkError && linkData.user) {
            await service
              .from('admin_users')
              .update({ auth_user_id: linkData.user.id })
              .eq('id', adminRow.id)
            authLinked = true
            inviteSent = true
            inviteMessage =
              'User added. Magic link generated — they can also request one from the admin login page.'
          } else {
            inviteMessage = `User added to admin_users, but Auth invite failed: ${inviteError.message}. They can still log in once you add them in Supabase Auth or use magic link from login.`
          }
        } else if (inviteData.user) {
          await service
            .from('admin_users')
            .update({ auth_user_id: inviteData.user.id })
            .eq('id', adminRow.id)
          authLinked = true
          inviteSent = true
          inviteMessage = 'User invited via Supabase Auth. They will receive an email to access the admin dashboard.'
        }
      }
    }

    return NextResponse.json({
      success: true,
      user: adminRow,
      authLinked,
      inviteSent,
      message: inviteMessage,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to add admin user'
    const status = message.includes('Super admin') ? 403 : message.includes('required') ? 401 : 500
    return NextResponse.json({ error: message }, { status })
  }
}

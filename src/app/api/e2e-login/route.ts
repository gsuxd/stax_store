import { signInTestUser } from '@/actions/auth'

// P0-8: este endpoint solo existe para e2e tests. En producción debe
// responder 404 aunque la URL sea conocida, para que no se pueda abusar
// del action signInTestUser (que no exige admin_profile) desde fuera.
export async function POST(request: Request) {
	if (process.env.NODE_ENV === 'production') {
		return new Response('Not Found', { status: 404 })
	}

	const { email, password } = await request.json()
	const result = await signInTestUser(email, password)
	return Response.json(result)
}

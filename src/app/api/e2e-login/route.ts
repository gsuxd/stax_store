import { signInTestUser } from '@/actions/auth'

export async function POST(request: Request) {
	const { email, password } = await request.json()
	const result = await signInTestUser(email, password)
	return Response.json(result)
}

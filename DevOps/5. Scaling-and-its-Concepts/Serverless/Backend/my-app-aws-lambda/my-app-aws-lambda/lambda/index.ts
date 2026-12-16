import { Hono } from 'hono'
import { handle } from '@hono/aws-lambda'

const app = new Hono()

app.get('/', (c) => c.json({
    message: "Healthy",
    success: true
}))

app.get('/health', (c) => c.json({
    message: "Healthy",
    success: true
}))


export const handler = handle(app)
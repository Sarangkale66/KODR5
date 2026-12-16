import { Hono } from 'hono'

const app = new Hono()

app.get('/health', (c) => {
  return c.json({
    success:true,
    message: "Healthy"
  })
})

export default app

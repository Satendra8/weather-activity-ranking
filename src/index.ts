import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { ApolloServer } from '@apollo/server'
import { expressMiddleware } from '@as-integrations/express5'

import { initDB, closePool } from './db'
import { typeDefs } from './graphql/schema'
import { resolvers } from './graphql/resolvers'

const PORT = process.env.PORT ?? '4000'

async function startServer(): Promise<void> {
  // 1. Ensure the DB table exists before accepting requests
  await initDB()

  const app = express()

  // 2. Build Apollo Server — same pattern as the gql repo
  const apollo = new ApolloServer({ typeDefs, resolvers })
  await apollo.start()

  app.use(cors())

  // 3. Mount GraphQL at /graphql
  app.use('/graphql', express.json(), expressMiddleware(apollo))

  // 4. Health check — confirm the server is up without a GraphQL client
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() })
  })

  const server = app.listen(Number(PORT), () => {
    console.log(`🚀 Server running at http://localhost:${PORT}/graphql`)
    console.log(`❤️  Health:         http://localhost:${PORT}/health`)
  })

  // 5. Graceful shutdown — drain the pool before process exits
  const shutdown = async (signal: string) => {
    console.log(`\n${signal} received — shutting down gracefully`)
    server.close(async () => {
      await closePool()
      process.exit(0)
    })
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT',  () => shutdown('SIGINT'))
}

startServer().catch(err => {
  console.error('❌ Failed to start server:', err)
  process.exit(1)
})

const sqlite3 = require('sqlite3')
const {open} = require('sqlite')
const path = require('path')
const express = require('express')
const app = express()
app.use(express.json())

const dbPath = path.join(__dirname, 'todoApplication.db')
let db = null

const initDb = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })

    await db.exec(`
      CREATE TABLE IF NOT EXISTS todo (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        todo TEXT,
        priority TEXT,
        status TEXT
      )
    `)

    app.listen(3000, () => {
      console.log('Server is running at http://localhost:3000/')
    })
  } catch (e) {
    console.error(`Error: ${e.message}`)
    process.exit(1)
  }
}

initDb()

app.get('/todos/', async (request, response) => {
  try {
    const {status, priority, search_q} = request.query
    let dbQuery = 'SELECT * FROM todo WHERE 1=1'
    const queryParams = []

    if (status) {
      dbQuery += ' AND status = ?'
      queryParams.push(status)
    }

    if (priority) {
      dbQuery += ' AND priority = ?'
      queryParams.push(priority)
    }

    if (search_q) {
      dbQuery += ' AND todo LIKE ?'
      queryParams.push(`%${search_q}%`)
    }

    const todos = await db.all(dbQuery, queryParams)
    response.send(
      todos.map(todo => ({
        id: todo.id,
        todo: todo.todo,
        priority: todo.priority,
        status: todo.status,
      })),
    )
  } catch (e) {
    response.status(500).send({error: e.message})
  }
})

app.get('/todos/:todoId/', async (request, response) => {
  try {
    const {todoId} = request.params
    const dbQuery = 'SELECT * FROM todo WHERE id = ?'
    const todo = await db.get(dbQuery, [todoId])
    response.send({
      id: todo.id,
      todo: todo.todo,
      priority: todo.priority,
      status: todo.status,
    })
  } catch (e) {
    response.status(500).send({error: e.message})
  }
})

app.post('/todos/', async (request, response) => {
  try {
    const {id, todo, priority, status} = request.body
    const dbQuery = `
      INSERT INTO todo (id, todo, priority, status) 
      VALUES (?, ?, ?, ?)
    `
    await db.run(dbQuery, [id, todo, priority, status])
    response.send('Todo Successfully Added')
  } catch (e) {
    response.status(500).send({error: e.message})
  }
})

app.put('/todos/:todoId/', async (request, response) => {
  try {
    const {todoId} = request.params
    const {status, priority, todo} = request.body
    let dbQuery = ''
    const queryParams = []

    if (status) {
      dbQuery = `
        UPDATE todo 
        SET status = ? 
        WHERE id = ?
      `
      queryParams.push(status, todoId)
      await db.run(dbQuery, queryParams)
      response.send('Status Updated')
    } else if (priority) {
      dbQuery = `
        UPDATE todo 
        SET priority = ? 
        WHERE id = ?
      `
      queryParams.push(priority, todoId)
      await db.run(dbQuery, queryParams)
      response.send('Priority Updated')
    } else if (todo) {
      dbQuery = `
        UPDATE todo 
        SET todo = ? 
        WHERE id = ?
      `
      queryParams.push(todo, todoId)
      await db.run(dbQuery, queryParams)
      response.send('Todo Updated')
    } else {
      response.status(400).send('Invalid Request')
    }
  } catch (e) {
    response.status(500).send({error: e.message})
  }
})

app.delete('/todos/:todoId/', async (request, response) => {
  try {
    const {todoId} = request.params
    const dbQuery = 'DELETE FROM todo WHERE id = ?'
    await db.run(dbQuery, [todoId])
    response.send('Todo Deleted')
  } catch (e) {
    response.status(500).send({error: e.message})
  }
})

module.exports = app

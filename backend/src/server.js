require ("dotenv").config ()

const app = require ("./app")
const { connect_database, close_database } = require ("./database")
const { initialize_admin } = require ("./services/auth.service")

async function start () {
    await connect_database ()
    await initialize_admin ()

    const port = Number (process.env.PORT || 3000)
    const server = app.listen (port, () => console.log (`Library API đang chạy tại cổng ${ port } `))

    process.on ("SIGINT", async () => {
        server.close ()
        await close_database ()
        process.exit (0)
    })
}

if (require.main === module) {
    start ().catch (error => {
        console.error ("Không thể khởi động backend:", error)
        process.exit (1)
    })
}

module.exports = { start }

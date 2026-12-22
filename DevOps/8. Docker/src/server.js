import express from "express"

const app = express()

app.use(express.json())
app.use(express.urlencoded({ extended:true }))

app.get("/health",(req, res)=>{
    res.json({
        success: true,
        message: "healthy",
        uptime: process.uptime()
    })
})

app.listen(8000,()=>{
    console.log("server listening on port:", 8000)
})
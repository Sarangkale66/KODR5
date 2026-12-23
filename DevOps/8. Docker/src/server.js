import "dotenv/config"
import express from "express"
import mongoose from "mongoose"
import connectMongo from "./config/mongo.js"
import User from "./models/user.model.js"
connectMongo();

const app = express();

app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.get("/health", (req, res) => {
    res.json({
        success: true,
        message: "healthy",
        uptime: process.uptime()
    })
})

app.post("/users", async (req, res) => {
    try {
        const { name, email } = req.body ?? {}
        if (!name || !email) {
            return res.status(400).json({
                success: false,
                message: "name and email are required"
            })
        }

        const user = await User.create({ name, email })
        res.status(201).json({
            success: true,
            message: "user created",
            data: user
        })
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "email already exists"
            })
        }
        res.status(500).json({
            success: false,
            message: "failed to create user",
            error: error.message
        })
    }
})

app.get("/users", async (req, res) => {
    try {
        const users = await User.find()
        res.json({
            success: true,
            data: users
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "failed to fetch users",
            error: error.message
        })
    }
})

app.get("/users/:id", async (req, res) => {
    try {
        const { id } = req.params
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "invalid user id"
            })
        }

        const user = await User.findById(id)
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "user not found"
            })
        }

        res.json({
            success: true,
            data: user
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "failed to fetch user",
            error: error.message
        })
    }
})

app.put("/users/:id", async (req, res) => {
    try {
        const { id } = req.params
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "invalid user id"
            })
        }

        const { name, email } = req.body ?? {}
        const user = await User.findByIdAndUpdate(
            id,
            { name, email },
            { new: true, runValidators: true }
        )
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "user not found"
            })
        }

        res.json({
            success: true,
            message: "user updated",
            data: user
        })
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "email already exists"
            })
        }
        res.status(500).json({
            success: false,
            message: "failed to update user",
            error: error.message
        })
    }
})

app.delete("/users/:id", async (req, res) => {
    try {
        const { id } = req.params
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "invalid user id"
            })
        }

        const user = await User.findByIdAndDelete(id)
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "user not found"
            })
        }

        res.json({
            success: true,
            message: "user deleted",
            data: user
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "failed to delete user",
            error: error.message
        })
    }
})

app.listen(process.env.PORT, () => {
    console.log("server listening on port:", 8000)
})

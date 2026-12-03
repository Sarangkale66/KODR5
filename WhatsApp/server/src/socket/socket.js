export default function initSocket(io) {
    io.on("connection", (socket)=> {
        console.log("connected", socket.id);
        socket.on("send-message", (data)=>{
            const { message, roomName } = data;
            console.log("message:", message, "roomName:", roomName)
            socket.broadcast.to(roomName).emit("receive-message", message)
        })
        socket.on("join-room", (chatId)=>{
            console.log("room-joined", { roomName:chatId }) 
            socket.join(chatId)
        })
        socket.on("leave-room", (chatId)=>{
            console.log("room-leave", { roomName:chatId }) 
            socket.leave(chatId)
        })
    })
}
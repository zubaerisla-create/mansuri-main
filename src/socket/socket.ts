import { io } from "socket.io-client";

export const socket = io("http://10.10.13.106:3000", {
    transports: ["websocket"],
});

socket.on("connect", () => {
    console.log("Connected:", socket.id);
});
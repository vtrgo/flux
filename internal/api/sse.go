package api

import (
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
)

type SSEHub struct {
	clients    map[chan []byte]bool
	broadcast  chan []byte
	register   chan chan []byte
	unregister chan chan []byte
}

var Hub *SSEHub

func InitHub() {
	Hub = &SSEHub{
		clients:    make(map[chan []byte]bool),
		broadcast:  make(chan []byte),
		register:   make(chan chan []byte),
		unregister: make(chan chan []byte),
	}
	go Hub.run()
}

func (h *SSEHub) run() {
	for {
		select {
		case client := <-h.register:
			h.clients[client] = true
		case client := <-h.unregister:
			if _, ok := h.clients[client]; ok {
				delete(h.clients, client)
				close(client)
			}
		case message := <-h.broadcast:
			for client := range h.clients {
				select {
				case client <- message:
				default:
					close(client)
					delete(h.clients, client)
				}
			}
		}
	}
}

func BroadcastEvent(eventType string, data interface{}) {
	if Hub == nil {
		return
	}
	payload, err := json.Marshal(data)
	if err != nil {
		slog.Error("Failed to marshal SSE payload", "event_type", eventType, "error", err)
		return
	}
	message := []byte(fmt.Sprintf("event: %s\ndata: %s\n\n", eventType, payload))
	Hub.broadcast <- message
}

func SSEHandler(w http.ResponseWriter, r *http.Request) {
	flusher, ok := w.(http.Flusher)
	if !ok {
		http.Error(w, "Streaming unsupported", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")

	clientChan := make(chan []byte, 10)
	Hub.register <- clientChan
	notify := r.Context().Done()
	_, _ = w.Write([]byte("event: connected\ndata: {\"status\": \"ok\"}\n\n"))
	flusher.Flush()

	for {
		select {
		case <-notify:
			Hub.unregister <- clientChan
			return
		case msg, ok := <-clientChan:
			if !ok {
				return
			}
			_, _ = w.Write(msg)
			flusher.Flush()
		}
	}
}

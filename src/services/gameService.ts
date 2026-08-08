import * as signalR from '@microsoft/signalr';
import type { RoomSettings } from '../types/game';

type Callback<T> = (data: T) => void;

class GameService {
  private connection: signalR.HubConnection | null = null;
  private onStatusChange: ((status: 'connecting' | 'connected' | 'disconnected') => void) | null = null;

  get isConnected(): boolean {
    return this.connection?.state === signalR.HubConnectionState.Connected;
  }

  async connect(
    serverUrl: string,
    sessionId: string,
    onStatusChange?: (status: 'connecting' | 'connected' | 'disconnected') => void
  ): Promise<void> {
    if (this.connection) {
      if (this.connection.state === signalR.HubConnectionState.Connected ||
          this.connection.state === signalR.HubConnectionState.Connecting ||
          this.connection.state === signalR.HubConnectionState.Reconnecting) {
        return;
      }
    }

    this.onStatusChange = onStatusChange ?? null;

    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(`${serverUrl}/gamehub?sessionId=${sessionId}`)
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Information)
      .build();

    this.connection.onreconnecting(() => {
      this.onStatusChange?.('connecting');
    });

    this.connection.onreconnected(() => {
      this.onStatusChange?.('connected');
    });

    this.connection.onclose(() => {
      this.onStatusChange?.('disconnected');
    });

    await this.connection.start();
  }

  disconnect(): void {
    this.connection?.stop();
    this.connection = null;
  }

  on<T>(event: string, callback: Callback<T>): () => void {
    this.connection?.on(event, callback as any);
    return () => {
      this.connection?.off(event, callback as any);
    };
  }

  async createRoom(nickname: string, modeId: string): Promise<{ roomCode: string; player: any }> {
    return this.connection!.invoke('CreateRoom', nickname, modeId);
  }

  async joinRoom(roomCode: string, nickname: string): Promise<{ room: any; player: any }> {
    return this.connection!.invoke('JoinRoom', roomCode, nickname);
  }

  async startGame(): Promise<{ success: boolean; error: string | null }> {
    return this.connection!.invoke('StartGame');
  }

  async sendStroke(stroke: any): Promise<void> {
    return this.connection!.invoke('SendStroke', stroke);
  }

  async sendGuess(text: string): Promise<void> {
    return this.connection!.invoke('SendGuess', text);
  }

  async leaveRoom(): Promise<void> {
    return this.connection!.invoke('LeaveRoom');
  }

  async nextRound(): Promise<void> {
    return this.connection!.invoke('NextRound');
  }

  async updateSettings(settings: RoomSettings): Promise<void> {
    return this.connection!.invoke('UpdateSettings', settings);
  }
}

export const gameService = new GameService();

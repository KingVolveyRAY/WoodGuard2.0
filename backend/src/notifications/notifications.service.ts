import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  async sendNotification(type: string, message: string, photo?: Buffer) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!token || !chatId) {
      this.logger.warn(`Telegram not configured. Cannot send: ${message}`);
      return false;
    }

    try {
      const baseUrl = `https://api.telegram.org/bot${token}`;
      let url = '';
      let options: RequestInit = {};

      if (photo) {
        url = `${baseUrl}/sendPhoto`;
        const formData = new FormData();
        formData.append('chat_id', chatId);
        formData.append('caption', message);
        formData.append('photo', new Blob([photo], { type: 'image/jpeg' }), 'photo.jpg');
        options = { method: 'POST', body: formData };
      } else {
        url = `${baseUrl}/sendMessage`;
        options = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: chatId, text: message })
        };
      }

      const response = await fetch(url, options);
      if (!response.ok) {
        throw new Error(`Telegram API responded with ${response.status}: ${await response.text()}`);
      }

      this.logger.log(`Telegram message sent: ${message}`);
      return true;
    } catch (e: any) {
      this.logger.error(`Failed to send Telegram message: ${e.message}`);
      return false;
    }
  }
}

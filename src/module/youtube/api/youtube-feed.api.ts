import axios from 'axios'
import { HTTP_TIMEOUT } from '../../../constant/app.constant'

export class YoutubeFeedApi {
  public static async getVideos(channelId: string) {
    const url = 'https://www.youtube.com/feeds/videos.xml'
    const response = await axios.get(url, {
      params: { channel_id: channelId },
      timeout: HTTP_TIMEOUT,
    })
    return response
  }
}

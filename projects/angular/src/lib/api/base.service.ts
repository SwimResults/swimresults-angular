export abstract class BaseService {
  protected readonly API_URL: string;

  protected constructor(API_URL: string) {
    this.API_URL = API_URL;
  }
}

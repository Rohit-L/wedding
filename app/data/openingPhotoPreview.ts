/**
 * The opening photo (/images/landing.webp) shrunk to 32 pixels wide, for the
 * first instant: it is drawn, stretched and so blurred, behind the real photo
 * on the sign-in page and the home page, and the real one covers it as soon
 * as it has arrived. Make it again if the opening photo changes:
 *   sips -Z 32 -s format jpeg -s formatOptions 60 public/images/landing.webp --out preview.jpg
 *   sips -d profile preview.jpg   (then base64 the file)
 */
const PREVIEW_OF = "/images/landing.webp";
const PREVIEW =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAASABIAAD/4QBMRXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAAB//8AAKACAAQAAAABAAAAIKADAAQAAAABAAAAGAAAAAD/7QA4UGhvdG9zaG9wIDMuMAA4QklNBAQAAAAAAAA4QklNBCUAAAAAABDUHYzZjwCyBOmACZjs+EJ+/8AAEQgAGAAgAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/bAEMAAgICAgICAwICAwUDAwMFBgUFBQUGCAYGBgYGCAoICAgICAgKCgoKCgoKCgwMDAwMDA4ODg4ODw8PDw8PDw8PD//bAEMBAgMDBAQEBwQEBxALCQsQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEP/dAAQAAv/aAAwDAQACEQMRAD8A/IOW2S716zttGlQb3A3zupRX9WLDaAPerWlw69NqF5eR2sc0lnu8xoW3RszMyrtZfvbm+7/er9FLP4e/AHzmjWGBW2svmXMzLtVv+2a16ZJ8K/hzH8HdS8ReB9P0/Vrz7TNEvn+Wyr5awN5isy7f3e77rfeZv9mvi7+7yyifRQwUNrnif7I3xF+Jfwu+MehaZ4nu3g0zU3giMcr77ZIH3eUwcnCITIWJGB61+lXxE+LXhTQfE39j3EizW+uapay3rRt5ix2u6Nplb7277vzbl+6395a/JL9nzw/qI0fVLrxbot3qVvotzfLbTx30MasqsytHJFJuVv3u7buWu51jw34b1a6W4t11vQb5fmjlg+zTRqy/d3Qq0atXs+7L91N+7E5oUZU7zpdT/9D6C0XwTp+seH49a8QWsHg/wWzrtkkVbjUL5v4VjkkVm/4EqrH/ALLVH8Q/EHgrU/CGr2ngp7fTrKysJIbOORTEkTlWwJSUYF3flyA2eScg5rvfH/8Aybv4I/34a+QtY/5EPxF/10/xr4rqj7KO9zF/ZhtdD1LzvCd5Hp81jb6XJPfRtJbTSXF18u5vMWTzG3SM0jf987f4atfDjw5pvj+9v9InATUp7Vn04IkoiMyYOxzECACMgk9OuD0PjX7H/wDyO+s/9g+f/wBGLX0f+y9/yP2kf9c5v5V6fKk7nLfSx//Z";

/**
 * The background layers for the opening photo, top first: the photo, its
 * blurred preview (only if the preview is of that photo), then a plain warm
 * grey for when there is no photo at all.
 */
export function openingPhotoLayers(photo: string): string {
  const layers = ["linear-gradient(160deg, #6b6558, #33312b)"];
  if (photo === PREVIEW_OF) layers.unshift(`url("${PREVIEW}")`);
  if (photo) layers.unshift(`url(${JSON.stringify(photo)})`);
  return layers.join(", ");
}

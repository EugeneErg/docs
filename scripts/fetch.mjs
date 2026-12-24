// fetch() for the scripts that read our repositories. GitHub answers 429 when two builds of the site go at once, and
// 5xx now and then: such an answer, or none, is asked for again a few times, after as long as GitHub says or twice as
// long each time. Any other answer is given as it is.
const attempts = 6;
const longest = 60;

const wait = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

export async function patiently(url, options = {}) {
  for (let attempt = 1; ; ++attempt) {
    let failure;
    let after;

    try {
      const response = await fetch(url, options);

      if (response.status !== 429 && response.status < 500) {
        return response;
      }

      if (attempt === attempts) {
        return response;
      }

      failure = response.status;
      after = Number(response.headers.get('retry-after'));
      await response.body?.cancel();
    } catch (error) {
      if (attempt === attempts) {
        throw error;
      }

      failure = error.message;
    }

    const seconds = Math.min(after || 2 ** attempt, longest);
    console.warn(`${url}: ${failure}, again in ${seconds} s`);
    await wait(seconds);
  }
}

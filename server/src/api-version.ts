/**
 * API versions. The version is the first path segment after the prefix: /api/v1/tasks.
 *
 * - A new version only for breaking changes (a removed or renamed field, a different
 *   status code or error shape). Adding a field or an endpoint stays in v1.
 * - To change one endpoint in v2, keep the v1 handler and add one next to it with
 *   `@Version(API_V2)`; for a whole controller, `@Controller({ path, version: [API_V1, API_V2] })`
 *   shares the handlers that did not change.
 * - Keep the old version until the clients that use it are gone: the Android app and the
 *   widget update only when the user installs a new APK. While it is on its way out, answer it
 *   with `Deprecation` and `Sunset` headers (RFC 9745, RFC 8594) from an interceptor.
 * - Health checks (/api/health, /api/ready) have no version: probes, Docker and CI call them.
 */
export const API_V1 = '1';

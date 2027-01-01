// Vercel supplies the network estimate at the edge. Keep addresses and precise
// coordinates out of the response and out of the application database.
export default function network(request, response) {
  response.setHeader('Cache-Control', 'private, no-store')
  const country = request.headers['x-vercel-ip-country']
  const region = request.headers['x-vercel-ip-country-region']
  const encoded = request.headers['x-vercel-ip-city']
  let city
  try {
    if (typeof encoded === 'string') city = decodeURIComponent(encoded).slice(0, 96)
  } catch {
    /* An incomplete city label is optional. */
  }
  response
    .status(200)
    .json(
      typeof country === 'string' && /^[A-Z]{2}$/.test(country)
        ? { country, region: typeof region === 'string' ? region.slice(0, 32) : undefined, city }
        : null,
    )
}

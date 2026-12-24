export async function request(user, logout, path, method = "GET", body) {
  const r = await fetch("/api/" + path, {
    method,
    headers: {
      Authorization: "Bearer " + user?.token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const json = await r.json();
  if (!r.ok) {
    if (r.status === 401 && user) logout();
    throw Error(json.message);
  }
  return json;
}

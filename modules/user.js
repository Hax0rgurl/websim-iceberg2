/**
 * Fetches the current user's information using Websim.
 * @param {Object} room - The WebsimSocket room instance
 * @returns {Promise<Object>} - User information
 */
export async function getCurrentUser(room) {
  if (!room) return null;
  
  try {
    const userInfo = await window.websim.getUser();
    const user = {
      username: userInfo.username || 'anonymous',
      id: room.clientId
    };
    console.log("Current user:", user.username);
    return user;
  } catch (error) {
    console.error("Error getting current user:", error);
    // Fallback to anonymous user if fetching fails
    return {
      username: "anonymous_" + (room.clientId ? room.clientId.substring(0, 4) : Date.now() % 10000),
      id: room.clientId || 'local_' + Date.now()
    };
  }
}
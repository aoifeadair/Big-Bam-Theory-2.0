(() => {
  const bucket = "xos-profile-photos";
  const client = () => window.XOS?.client;
  const mimeToExtension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
  const cache = new Map();
  function validate(file) {
    if (!file) return;
    if (!Object.hasOwn(mimeToExtension, file.type)) throw new Error("Choose a JPG, PNG or WebP image.");
    if (file.size < 1 || file.size > 5 * 1024 * 1024) throw new Error("Your photo must be smaller than 5 MB.");
  }
  async function signedUrl(path) {
    if (!path) return null;
    const cached = cache.get(path);
    if (cached && Date.now() < cached.expiresAt) return cached.url;
    const { data, error } = await client().storage.from(bucket).createSignedUrl(path, 300);
    if (error) throw error;
    cache.set(path, { url: data.signedUrl, expiresAt: Date.now() + 240000 });
    return data.signedUrl;
  }
  async function setAvatar(container, path, fallback = "♡") {
    if (!container) return;
    const requestPath = path || "";
    container.dataset.photoPath = requestPath;
    container.textContent = fallback;
    if (!requestPath) return;
    try {
      const url = await signedUrl(requestPath);
      if (container.dataset.photoPath !== requestPath || !container.isConnected) return;
      const image = document.createElement("img");
      image.className = "xos-avatar-img";
      image.alt = "";
      image.loading = "lazy";
      image.src = url;
      image.onerror = () => { if (container.contains(image)) container.textContent = fallback; };
      container.replaceChildren(image);
    } catch (error) {
      console.warn("Profile photo unavailable:", error.message);
    }
  }
  async function avatarPaths(userIds) {
    const ids = [...new Set(userIds.filter(Boolean))];
    if (!ids.length) return new Map();
    const { data, error } = await client().from("student_profiles")
      .select("id,avatar_path").in("id", ids);
    if (error) throw error;
    return new Map((data || []).map((p) => [p.id, p.avatar_path]));
  }
  async function uploadForUser(userId, file, previousPath) {
    validate(file);
    const extension = mimeToExtension[file.type];
    const path = `${userId}/avatar-${Date.now()}.${extension}`;
    const storage = client().storage.from(bucket);
    const { error: uploadError } = await storage.upload(path, file, {
      contentType: file.type, cacheControl: "60", upsert: false
    });
    if (uploadError) throw uploadError;
    const { error: updateError } = await client().from("student_profiles")
      .update({ avatar_path: path, updated_at: new Date().toISOString() }).eq("id", userId);
    if (updateError) {
      await storage.remove([path]);
      throw updateError;
    }
    if (previousPath && previousPath !== path) {
      const { error: removeError } = await storage.remove([previousPath]);
      if (removeError) console.warn("Old avatar cleanup:", removeError.message);
    }
    cache.delete(previousPath);
    return path;
  }
  window.XOSPhotos = { validate, signedUrl, setAvatar, avatarPaths, uploadForUser };
})();

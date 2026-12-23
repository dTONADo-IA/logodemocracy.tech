const PedagogicalProfile = require('../models/PedagogicalProfile');
const User = require('../models/User');
const LearningMap = require('../models/LearningMap');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { sesionInvitado } = require('../middlewares/entradaSegura');

/* URL firmada estable por tramo de 1 hora (vale hasta 2 h): misma URL en cada
   carga de página, así el navegador reutiliza la imagen en caché. */
function _signedAvatarUrl(avatarId, userId) {
  const hour = 3600;
  const bucket = Math.floor(Date.now() / 1000 / hour) * hour;
  const token = jwt.sign(
    { avatarId: String(avatarId), userId: String(userId), purpose: 'avatar-read', iat: bucket, exp: bucket + 2 * hour },
    process.env.JWT_SECRET
  );
  return '/api/profile/avatar/' + String(avatarId) + '?token=' + encodeURIComponent(token);
}

exports.getProfile = async (req, res, next) => {
  try {
    const sid = sesionInvitado(req.query.sessionId);
    if (!req.user && !sid) return res.json({ profile: { completed_tests: [], raw_variables: {} } });
    // userId: null deja fuera los perfiles que ya pertenecen a una cuenta.
    const query = req.user ? { userId: req.user._id } : { sessionId: sid, userId: null };
    let profile = await PedagogicalProfile.findOne(query);

    if (!profile && req.user) {
      profile = await PedagogicalProfile.create({ userId: req.user._id });
    }

    res.json({ profile: profile || { completed_tests: [], raw_variables: {} } });
  } catch (error) {
    next(error);
  }
};

exports.getLearningMap = async (req, res, next) => {
  try {
    const sid = sesionInvitado(req.query.sessionId);
    const query = req.user
      ? { userId: req.user._id }
      : { sessionId: sid, userId: null };

    if (!req.user && !sid) {
      return res.status(400).json({
        error: 'Se requiere sessionId para usuario invitado.'
      });
    }

    let learningMap = await LearningMap.findOne(query);

    if (!learningMap) {
      learningMap = await LearningMap.create(req.user ? { userId: req.user._id } : { sessionId: sid });
    }

    res.json({ learningMap });
  } catch (error) {
    next(error);
  }
};


/* =========================================================
   PERFIL PERSONAL DEL USUARIO
========================================================= */

const VALID_EDUCATION = [
  'basica', 'media', 'tecnica', 'universitaria', 'posgrado', 'prefiero_no_decir'
];

function _userInfoResponse(user) {
  return {
    email: user.email,
    name: user.name,
    display_name: user.display_name || null,
    bio: user.bio || null,
    education_level: user.education_level || null,
    avatar_id: user.avatar_id || null,
    avatar: user.avatar || { kind: 'initial', value: null },
    avatar_url: user.avatar && user.avatar.kind === 'upload' && user.avatar.value
      ? _signedAvatarUrl(user.avatar.value, user._id)
      : null,
    interests: user.interests || [],
    age_range: user.age_range || null,
    pronouns: user.pronouns || null,
    nationality: user.nationality || null,
    country: user.country || null
  };
}

exports.getUserInfo = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Se requiere sesión.' });
    }

    const user = await User.findById(req.user._id).select(
      'email name display_name bio education_level avatar_id avatar interests age_range pronouns nationality country'
    );

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    res.json({ user: _userInfoResponse(user) });
  } catch (error) {
    next(error);
  }
};

exports.updateUserInfo = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Se requiere sesión.' });
    }

    const update = {};

    if ('display_name' in req.body) {
      const v = req.body.display_name;
      if (v !== null && typeof v !== 'string') {
        return res.status(400).json({ error: 'display_name debe ser texto o null.' });
      }
      const clean = v === null ? null : v.trim();
      if (clean !== null && clean.length > 50) {
        return res.status(400).json({ error: 'display_name supera 50 caracteres.' });
      }
      update.display_name = clean || null;
    }

    if ('bio' in req.body) {
      const v = req.body.bio;
      if (v !== null && typeof v !== 'string') {
        return res.status(400).json({ error: 'bio debe ser texto o null.' });
      }
      const clean = v === null ? null : v.trim();
      if (clean !== null && clean.length > 300) {
        return res.status(400).json({ error: 'bio supera 300 caracteres.' });
      }
      update.bio = clean || null;
    }

    if ('education_level' in req.body) {
      const v = req.body.education_level;
      if (v !== null && !VALID_EDUCATION.includes(v)) {
        return res.status(400).json({ error: 'education_level inválido.' });
      }
      update.education_level = v;
    }

    if ('avatar' in req.body) {
      const avatar = req.body.avatar;
      const validKinds = ['initial', 'preset'];
      if (!avatar || typeof avatar !== 'object' || !validKinds.includes(avatar.kind)) {
        return res.status(400).json({ error: 'Configuración de avatar inválida.' });
      }
      if (avatar.kind === 'preset' && !/^(bosque|montana|rio|valle|colinas|costa|nube|gotas|cactus|pinas|flores|uvas|libro|faro|puerta|cafe|fox|owl|cat|dog|wolf|bear|rabbit|turtle|octopus|whale|butterfly|leaf)$/.test(avatar.value || '')) {
        return res.status(400).json({ error: 'Avatar preconfigurado no válido.' });
      }
      update.avatar = { kind: avatar.kind, value: avatar.kind === 'preset' ? avatar.value : null };
      update.avatar_id = null;
    }

    if ('avatar_id' in req.body) {
      const v = req.body.avatar_id;
      if (v !== null && typeof v !== 'string') {
        return res.status(400).json({ error: 'avatar_id debe ser texto o null.' });
      }
      update.avatar_id = v || null;
      if (!('avatar' in req.body)) update.avatar = { kind: 'initial', value: null };
    }

    if ('interests' in req.body) {
      const v = req.body.interests;
      if (!Array.isArray(v)) {
        return res.status(400).json({ error: 'interests debe ser una lista.' });
      }
      const clean = v
        .filter(function (i) { return typeof i === 'string'; })
        .map(function (i) { return i.trim(); })
        .filter(function (i) { return i.length > 0 && i.length <= 30; })
        .slice(0, 20);
      update.interests = clean;
    }

    if ('age_range' in req.body) {
      const v = req.body.age_range;
      const valid = ['menos_18', '18_25', '26_35', '36_50', '51_65', 'mas_65', 'prefiero_no_decir'];
      if (v !== null && !valid.includes(v)) {
        return res.status(400).json({ error: 'age_range inválido.' });
      }
      update.age_range = v;
    }

    if ('pronouns' in req.body) {
      const v = req.body.pronouns;
      const valid = ['el', 'ella', 'elle', 'prefiero_no_decir'];
      if (v !== null && !valid.includes(v)) {
        return res.status(400).json({ error: 'pronouns inválido.' });
      }
      update.pronouns = v;
    }

    if ('nationality' in req.body) {
      const v = req.body.nationality;
      if (v !== null && typeof v !== 'string') {
        return res.status(400).json({ error: 'nationality debe ser texto o null.' });
      }
      const clean = v === null ? null : v.trim();
      if (clean !== null && clean.length > 60) {
        return res.status(400).json({ error: 'nationality supera 60 caracteres.' });
      }
      update.nationality = clean || null;
    }

    if ('country' in req.body) {
      const v = req.body.country;
      if (v !== null && typeof v !== 'string') {
        return res.status(400).json({ error: 'country debe ser texto o null.' });
      }
      const clean = v === null ? null : v.trim();
      if (clean !== null && clean.length > 60) {
        return res.status(400).json({ error: 'country supera 60 caracteres.' });
      }
      update.country = clean || null;
    }

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ error: 'No se enviaron campos para actualizar.' });
    }

    const previousUser = update.avatar
      ? await User.findById(req.user._id).select('avatar')
      : null;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: update },
      { new: true, runValidators: true }
    ).select('email name display_name bio education_level avatar_id avatar interests age_range pronouns nationality country');

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    // Eliminar el binario anterior cuando se cambia a inicial o preset.
    const previousAvatarId = previousUser && previousUser.avatar && previousUser.avatar.kind === 'upload'
      ? previousUser.avatar.value
      : null;
    const currentAvatarId = user.avatar && user.avatar.kind === 'upload' ? user.avatar.value : null;
    if (previousAvatarId && previousAvatarId !== currentAvatarId && mongoose.isValidObjectId(previousAvatarId)) {
      const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'user_avatars' });
      await bucket.delete(new mongoose.Types.ObjectId(previousAvatarId)).catch(function () {});
    }

    console.log('[PROFILE] Actualizado para userId=' + req.user._id);
    res.json({ user: _userInfoResponse(user) });
  } catch (error) {
    next(error);
  }
};


/* Avatar personal: el navegador reduce la imagen a WebP (o JPEG en Safari) antes de enviarla.
   GridFS almacena el binario; User conserva solamente el identificador. */
exports.uploadAvatar = async (req, res, next) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Se requiere sesión.' });
    const dataUrl = req.body && req.body.dataUrl;
    const match = typeof dataUrl === 'string' && dataUrl.match(/^data:image\/(webp|jpeg);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) return res.status(400).json({ error: 'La imagen debe enviarse en formato WebP o JPEG.' });

    const contentType = 'image/' + match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length < 16 || buffer.length > 2 * 1024 * 1024) {
      return res.status(413).json({ error: 'La imagen debe pesar como máximo 2 MB.' });
    }
    const isWebp = buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
    const isJpeg = buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF;
    if ((contentType === 'image/webp' && !isWebp) || (contentType === 'image/jpeg' && !isJpeg)) {
      return res.status(400).json({ error: 'El archivo no es una imagen válida.' });
    }

    const db = mongoose.connection.db;
    if (!db) return res.status(503).json({ error: 'Almacenamiento no disponible.' });
    const bucket = new mongoose.mongo.GridFSBucket(db, { bucketName: 'user_avatars' });
    const uploadStream = bucket.openUploadStream('avatar-' + req.user._id + (contentType === 'image/jpeg' ? '.jpg' : '.webp'), {
      contentType: contentType,
      metadata: { userId: String(req.user._id), contentType: contentType }
    });
    uploadStream.end(buffer);
    await new Promise((resolve, reject) => {
      uploadStream.on('finish', resolve);
      uploadStream.on('error', reject);
    });

    const user = await User.findById(req.user._id);
    if (!user) {
      await bucket.delete(uploadStream.id).catch(() => {});
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }
    const oldId = user.avatar && user.avatar.kind === 'upload' ? user.avatar.value : null;
    user.avatar = { kind: 'upload', value: String(uploadStream.id) };
    user.avatar_id = null;
    await user.save();

    if (oldId && mongoose.isValidObjectId(oldId)) {
      await bucket.delete(new mongoose.Types.ObjectId(oldId)).catch(() => {});
    }

    res.status(201).json({
      avatar: { kind: 'upload', value: String(uploadStream.id) },
      avatar_url: _signedAvatarUrl(uploadStream.id, req.user._id)
    });
  } catch (error) { next(error); }
};

exports.getAvatarImage = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.sendStatus(404);
    const token = req.query.token;
    if (!token) return res.sendStatus(401);
    let access;
    try {
      access = jwt.verify(token, process.env.JWT_SECRET);
    } catch (tokenError) {
      return res.sendStatus(401);
    }
    if (access.purpose !== 'avatar-read' || access.avatarId !== req.params.id || !mongoose.isValidObjectId(access.userId)) {
      return res.sendStatus(403);
    }
    const owner = await User.findOne({
      _id: access.userId,
      'avatar.kind': 'upload',
      'avatar.value': req.params.id
    }).select('_id');
    if (!owner) return res.sendStatus(404);
    const db = mongoose.connection.db;
    if (!db) return res.sendStatus(404);
    const bucket = new mongoose.mongo.GridFSBucket(db, { bucketName: 'user_avatars' });
    const id = new mongoose.Types.ObjectId(req.params.id);
    const files = await db.collection('user_avatars.files').find({ _id: id }).limit(1).toArray();
    const storedType = files.length && files[0].metadata ? files[0].metadata.contentType : null;
    if (storedType !== 'image/webp' && storedType !== 'image/jpeg') return res.sendStatus(404);
    res.set('Content-Type', storedType);
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Cache-Control', 'private, max-age=3600');
    bucket.openDownloadStream(id).pipe(res);
  } catch (error) { next(error); }
};

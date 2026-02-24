import { supabase } from './supabase';

export type PropertySnapshot = {
  id: string;
  nome: string;
  imagem?: string;
  valor?: string;
  m2?: string;
  localizacao?: string;
  link?: string;
  quartos?: string;
  garagem?: string;
  site?: string;
};

export type Invite = { fromId: string; fromUsername: string };

export type Match = { property: PropertySnapshot; withUserId?: string };

export type User = {
  id: string;
  username: string;
  password?: string;
  likedProperties: PropertySnapshot[];
  dislikedProperties: PropertySnapshot[];
  invites: Invite[];
  roommates: string[];
  matches: Match[];
};

let currentUserId: string | null = null;

// Initialize current user from session storage
export async function initializeAuth() {
  try {
    const stored = sessionStorage.getItem('app_current_user_id_v2');
    if (stored) {
      currentUserId = stored;
    }
  } catch (e) {
    console.error('initializeAuth error', e);
  }
}

export function setCurrentUserId(id: string | null) {
  if (id) {
    sessionStorage.setItem('app_current_user_id_v2', id);
    currentUserId = id;
  } else {
    sessionStorage.removeItem('app_current_user_id_v2');
    currentUserId = null;
  }
}

export async function getAllUsers(): Promise<User[]> {
  try {
    const { data: users, error } = await supabase
      .from('users')
      .select('id, username');

    if (error) throw error;

    const result: User[] = [];
    for (const user of users || []) {
      const fullUser = await getUserById(user.id);
      if (fullUser) result.push(fullUser);
    }

    return result;
  } catch (e) {
    console.error('getAllUsers error', e);
    return [];
  }
}

export async function getUserById(id: string): Promise<User | undefined> {
  try {
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, username')
      .eq('id', id)
      .single();

    if (userError || !userData) {
      console.error('getUserById error', userError);
      return undefined;
    }

    // Get liked properties
    const { data: liked, error: likedError } = await supabase
      .from('liked_properties')
      .select('property_data')
      .eq('user_id', id);

    // Get disliked properties
    const { data: disliked, error: dislikedError } = await supabase
      .from('disliked_properties')
      .select('property_data')
      .eq('user_id', id);

    // Get invites
    const { data: invites, error: invitesError } = await supabase
      .from('invites')
      .select('from_user_id, from_username')
      .eq('to_user_id', id);

    // Get roommates
    const { data: roommatePairs, error: roommatesError } = await supabase
      .from('roommates')
      .select('user_a_id, user_b_id')
      .or(`user_a_id.eq.${id},user_b_id.eq.${id}`);

    // Get matches
    const { data: matches, error: matchesError } = await supabase
      .from('matches')
      .select('user_a_id, user_b_id, property_data')
      .or(`user_a_id.eq.${id},user_b_id.eq.${id}`);

    const roommates = roommatePairs?.flatMap(pair => {
      if (pair.user_a_id === id) return [pair.user_b_id];
      return [pair.user_a_id];
    }) || [];

    const matchList = matches?.map(m => ({
      property: m.property_data as PropertySnapshot,
      withUserId: m.user_a_id === id ? m.user_b_id : m.user_a_id
    })) || [];

    return {
      id: userData.id,
      username: userData.username,
      likedProperties: liked?.map(item => item.property_data as PropertySnapshot) || [],
      dislikedProperties: disliked?.map(item => item.property_data as PropertySnapshot) || [],
      invites: invites?.map(i => ({ fromId: i.from_user_id, fromUsername: i.from_username })) || [],
      roommates,
      matches: matchList
    };
  } catch (e) {
    console.error('getUserById error', e);
    return undefined;
  }
}

export async function getCurrentUser(): Promise<User | null> {
  if (!currentUserId) return null;
  return await getUserById(currentUserId) || null;
}

export async function registerUser(
  username: string,
  password: string
): Promise<{ success: boolean; message?: string; user?: User }> {
  try {
    // Check if user already exists
    const { data: existing, error: checkError } = await supabase
      .from('users')
      .select('id')
      .ilike('username', username)
      .single();

    if (existing) {
      return { success: false, message: 'Usuário já existe' };
    }

    // Create new user
    const userId = `user-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const { error: insertError } = await supabase
      .from('users')
      .insert([{ id: userId, username, password }]);

    if (insertError) {
      console.error('registerUser insert error', insertError);
      return { success: false, message: 'Erro ao criar usuário' };
    }

    const user = await getUserById(userId);
    setCurrentUserId(userId);

    return { success: true, user: user || undefined };
  } catch (e: any) {
    console.error('registerUser error', e);
    return { success: false, message: 'Erro ao criar usuário' };
  }
}

export async function loginUser(
  username: string,
  password: string
): Promise<{ success: boolean; message?: string; user?: User }> {
  try {
    const { data: users, error } = await supabase
      .from('users')
      .select('id, password')
      .ilike('username', username);

    if (error || !users || users.length === 0) {
      return { success: false, message: 'Usuário não encontrado' };
    }

    const user = users[0];
    if (user.password !== password) {
      return { success: false, message: 'Senha inválida' };
    }

    const fullUser = await getUserById(user.id);
    setCurrentUserId(user.id);

    return { success: true, user: fullUser || undefined };
  } catch (e: any) {
    console.error('loginUser error', e);
    return { success: false, message: 'Erro ao fazer login' };
  }
}

export function logoutUser() {
  setCurrentUserId(null);
}

export async function addInvite(
  toUserId: string,
  fromUserId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const toUser = await getUserById(toUserId);
    const fromUser = await getUserById(fromUserId);

    if (!toUser || !fromUser) {
      return { success: false, message: 'Usuário inválido' };
    }

    // Check if invite already exists
    const { data: existing, error: checkError } = await supabase
      .from('invites')
      .select('id')
      .eq('to_user_id', toUserId)
      .eq('from_user_id', fromUserId)
      .single();

    if (existing) {
      return { success: false, message: 'Convite já enviado' };
    }

    const inviteId = `invite-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const { error: insertError } = await supabase
      .from('invites')
      .insert([{
        id: inviteId,
        to_user_id: toUserId,
        from_user_id: fromUserId,
        from_username: fromUser.username
      }]);

    if (insertError) {
      return { success: false, message: 'Erro ao enviar convite' };
    }

    return { success: true };
  } catch (e: any) {
    console.error('addInvite error', e);
    return { success: false, message: 'Erro ao enviar convite' };
  }
}

export async function acceptInvite(
  userId: string,
  fromUserId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const user = await getUserById(userId);
    const fromUser = await getUserById(fromUserId);

    if (!user || !fromUser) {
      return { success: false, message: 'Usuário inválido' };
    }

    // Remove invite
    await supabase
      .from('invites')
      .delete()
      .eq('to_user_id', userId)
      .eq('from_user_id', fromUserId);

    // Create roommate relationship both ways
    const roommateId1 = `roommate-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    await supabase
      .from('roommates')
      .insert([{
        id: roommateId1,
        user_a_id: userId,
        user_b_id: fromUserId
      }]);

    return { success: true };
  } catch (e: any) {
    console.error('acceptInvite error', e);
    return { success: false, message: 'Erro ao aceitar convite' };
  }
}

export async function addLikeForUser(
  userId: string,
  property: PropertySnapshot
): Promise<string[]> {
  try {
    const user = await getUserById(userId);
    if (!user) return [];

    // Check if already liked
    const alreadyLiked = user.likedProperties.some(p => propertiesEqual(p, property));
    if (alreadyLiked) {
      return [];
    }

    // Add to liked_properties
    const likeId = `like-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    await supabase
      .from('liked_properties')
      .insert([{
        id: likeId,
        user_id: userId,
        property_data: property
      }]);

    // Remove from disliked_properties
    await supabase
      .from('disliked_properties')
      .delete()
      .eq('user_id', userId)
      .filter('property_data->id', 'eq', property.id);

    // Check roommates for matches
    const createdMatches: string[] = [];
    if (user.roommates && user.roommates.length > 0) {
      for (const rmId of user.roommates) {
        const other = await getUserById(rmId);
        if (!other) continue;

        const matchExists = other.likedProperties.some(p => propertiesEqual(p, property));
        if (matchExists) {
          await addMatchBetweenUsers(userId, rmId, property);
          createdMatches.push(rmId);
        }
      }
    }

    return createdMatches;
  } catch (e: any) {
    console.error('addLikeForUser error', e);
    return [];
  }
}

export async function addDislikeForUser(
  userId: string,
  property: PropertySnapshot
): Promise<void> {
  try {
    const user = await getUserById(userId);
    if (!user) return;

    // Check if already disliked
    const alreadyDisliked = user.dislikedProperties.some(p => propertiesEqual(p, property));
    if (!alreadyDisliked) {
      // Add to disliked_properties
      const dislikeId = `dislike-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      await supabase
        .from('disliked_properties')
        .insert([{
          id: dislikeId,
          user_id: userId,
          property_data: property
        }]);

      // Remove from liked_properties
      await supabase
        .from('liked_properties')
        .delete()
        .eq('user_id', userId)
        .filter('property_data->id', 'eq', property.id);
    }
  } catch (e: any) {
    console.error('addDislikeForUser error', e);
  }
}

export async function addMatchBetweenUsers(
  userAId: string,
  userBId: string,
  property: PropertySnapshot
): Promise<void> {
  try {
    const userA = await getUserById(userAId);
    const userB = await getUserById(userBId);
    if (!userA || !userB) return;

    // Check if match already exists
    const existingA = userA.matches.some(m => propertiesEqual(m.property, property) && m.withUserId === userBId);
    const existingB = userB.matches.some(m => propertiesEqual(m.property, property) && m.withUserId === userAId);

    if (!existingA) {
      const matchId = `match-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      await supabase
        .from('matches')
        .insert([{
          id: matchId,
          user_a_id: userAId,
          user_b_id: userBId,
          property_data: property
        }]);
    }

    if (!existingB) {
      const matchId = `match-${Date.now() + 1}-${Math.random().toString(36).slice(2, 9)}`;
      await supabase
        .from('matches')
        .insert([{
          id: matchId,
          user_a_id: userBId,
          user_b_id: userAId,
          property_data: property
        }]);
    }
  } catch (e: any) {
    console.error('addMatchBetweenUsers error', e);
  }
}

export async function getUserLikes(userId: string): Promise<PropertySnapshot[]> {
  const u = await getUserById(userId);
  return u ? u.likedProperties : [];
}

export async function getUserDislikes(userId: string): Promise<PropertySnapshot[]> {
  const u = await getUserById(userId);
  return u ? u.dislikedProperties : [];
}

export async function getUserMatches(userId: string): Promise<Match[]> {
  const u = await getUserById(userId);
  if (!u) return [];
  return u.matches;
}

function normalize(s?: string) {
  if (!s) return '';
  return s.replace(/\s+/g, ' ').trim().toLowerCase();
}

function propertiesEqual(a: PropertySnapshot, b: PropertySnapshot) {
  if (!a || !b) return false;
  if (a.id && b.id && a.id === b.id) return true;
  if (a.link && b.link && normalize(a.link) === normalize(b.link)) return true;
  const na = normalize(a.nome || '');
  const nb = normalize(b.nome || '');
  const la = normalize(a.localizacao || '');
  const lb = normalize(b.localizacao || '');
  const va = normalize(a.valor || '');
  const vb = normalize(b.valor || '');
  if (na && nb && la && lb) {
    if (na === nb && la === lb) return true;
  }
  if (na && nb && va && vb && na === nb && va === vb) return true;
  return false;
}

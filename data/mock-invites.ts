export interface MockInvite {
  code: string;
  email: string;
  kidName: string;
  kidRoom: string;
  kidInitial: string;
  kidAvatarColor: string;
  kidAvatarTextColor: string;
}

export const MOCK_INVITE: MockInvite = {
  code: "7K4P9",
  email: "lucia.fernandez@gmail.com",
  kidName: "Mateo",
  kidRoom: "Sala Soles",
  kidInitial: "M",
  kidAvatarColor: "#A9D9E8",
  kidAvatarTextColor: "#1F7A93",
};

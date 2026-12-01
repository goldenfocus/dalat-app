export type SprintLanguage = "en" | "vi";

type SprintWord = {
  answer: Record<SprintLanguage, string>;
  clues: Record<SprintLanguage, readonly [string, string, string]>;
  phrase: Record<SprintLanguage, string>;
};

export const sprintWords: readonly SprintWord[] = [
  {
    answer: { en: "market", vi: "chợ" },
    clues: {
      en: ["A neighborhood wakes up around me.", "Many people sell food here.", "Buy fresh vegetables from the stalls here."],
      vi: ["Một khu phố thức dậy quanh nơi này.", "Ở đây có nhiều người bán đồ ăn.", "Bạn có thể mua rau tươi ở các sạp tại đây."],
    },
    phrase: { en: "Where’s the nearest market?", vi: "Chợ gần đây nhất ở đâu?" },
  },
  {
    answer: { en: "ferry", vi: "phà" },
    clues: {
      en: ["I connect places without building a road.", "I follow a regular route across water.", "I’m a boat that carries people and sometimes cars across."],
      vi: ["Tôi nối hai nơi với nhau mà không cần xây đường.", "Tôi chạy theo tuyến cố định trên mặt nước.", "Tôi là tàu chở người, đôi khi chở cả xe, sang bờ bên kia."],
    },
    phrase: { en: "When does the next ferry leave?", vi: "Chuyến phà tiếp theo khởi hành lúc mấy giờ?" },
  },
  {
    answer: { en: "umbrella", vi: "ô" },
    clues: {
      en: ["I spend sunny days folded up.", "I open when the sky turns gray.", "Hold me overhead to stay dry in the rain."],
      vi: ["Trời nắng, tôi thường được gấp lại.", "Tôi mở ra khi trời chuyển xám.", "Cầm tôi trên đầu để khỏi ướt khi trời mưa."],
    },
    phrase: { en: "Can we share your umbrella?", vi: "Mình che ô chung được không?" },
  },
  {
    answer: { en: "recipe", vi: "công thức" },
    clues: {
      en: ["I can travel across generations without leaving the kitchen.", "I tell you how much of each ingredient you need.", "Follow my steps to cook a particular dish."],
      vi: ["Tôi có thể truyền qua nhiều thế hệ mà vẫn ở trong bếp.", "Tôi ghi lượng cần dùng của từng nguyên liệu.", "Làm theo các bước của tôi để nấu một món ăn."],
    },
    phrase: { en: "Could you share your recipe?", vi: "Bạn cho mình xin công thức được không?" },
  },
  {
    answer: { en: "lantern", vi: "đèn lồng" },
    clues: {
      en: ["People sometimes carry me during evening festivals.", "I protect a little light inside a frame.", "Carry me to light your way in the dark."],
      vi: ["Người ta đôi khi mang tôi đi chơi lễ hội vào buổi tối.", "Tôi có một khung bảo vệ nguồn sáng nhỏ bên trong.", "Bạn có thể xách tôi để soi đường trong bóng tối."],
    },
    phrase: { en: "Let’s hang a lantern by the door.", vi: "Mình treo một chiếc đèn lồng cạnh cửa nhé." },
  },
  {
    answer: { en: "ticket", vi: "vé" },
    clues: {
      en: ["I can be smaller than your hand.", "Someone usually checks me before you go in.", "Buy me to see a show or ride a train."],
      vi: ["Tôi có thể nhỏ hơn bàn tay bạn.", "Người ta thường kiểm tra tôi trước khi bạn vào.", "Bạn mua tôi để xem một buổi diễn hoặc đi tàu."],
    },
    phrase: { en: "I’d like two tickets, please.", vi: "Cho mình hai vé nhé." },
  },
  {
    answer: { en: "teapot", vi: "ấm trà" },
    clues: {
      en: ["I’m happiest when guests come over.", "I usually have a lid, a handle, and a spout.", "You brew tea inside me and pour it into cups."],
      vi: ["Tôi thường được dùng khi có khách đến chơi.", "Tôi thường có nắp, quai và vòi.", "Bạn pha trà trong tôi rồi rót ra từng tách."],
    },
    phrase: { en: "Should I bring the teapot over?", vi: "Mình mang ấm trà qua nhé?" },
  },
  {
    answer: { en: "souvenir", vi: "quà lưu niệm" },
    clues: {
      en: ["I go home with you even when the trip is over.", "A postcard or magnet can be one.", "You keep me to remember somewhere you visited."],
      vi: ["Chuyến đi kết thúc rồi mà tôi vẫn theo bạn về nhà.", "Một tấm bưu thiếp hay nam châm có thể là tôi.", "Bạn giữ tôi để nhớ nơi mình từng ghé thăm."],
    },
    phrase: { en: "I’m looking for a small souvenir.", vi: "Mình đang tìm một món quà lưu niệm nhỏ." },
  },
  {
    answer: { en: "bridge", vi: "cầu" },
    clues: {
      en: ["I connect places that seem close but are hard to reach.", "People move over me while water flows below.", "Cross me to get to the other side of a river."],
      vi: ["Tôi nối hai nơi tưởng chừng rất gần mà khó đi qua.", "Người ta đi trên tôi, còn nước chảy bên dưới.", "Đi qua tôi để sang bờ kia của con sông."],
    },
    phrase: { en: "Let’s meet by the bridge.", vi: "Mình gặp nhau ở gần cây cầu nhé." },
  },
  {
    answer: { en: "museum", vi: "bảo tàng" },
    clues: {
      en: ["You can visit the past inside me.", "People display objects and tell their stories here.", "Come here to see collections of art, history, or science."],
      vi: ["Bạn có thể ghé thăm quá khứ bên trong tôi.", "Ở đây người ta trưng bày hiện vật và kể câu chuyện của chúng.", "Đến đây để xem các bộ sưu tập về nghệ thuật, lịch sử hoặc khoa học."],
    },
    phrase: { en: "What time does the museum open?", vi: "Bảo tàng mở cửa lúc mấy giờ?" },
  },
  {
    answer: { en: "raincoat", vi: "áo mưa" },
    clues: {
      en: ["I’m useful when the sky changes its mind.", "Water slides off me while you walk.", "Wear me over your clothes to keep dry in the rain."],
      vi: ["Tôi rất hữu ích khi thời tiết đổi ý.", "Nước trượt khỏi tôi khi bạn đi bộ.", "Mặc tôi bên ngoài quần áo để khỏi bị ướt khi trời mưa."],
    },
    phrase: { en: "I think I’ll bring a raincoat.", vi: "Chắc mình sẽ mang theo áo mưa." },
  },
];

function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gu, "d").replace(/[^a-z0-9\s]/gu, "").trim().replace(/\s+/gu, " ");
}

const aliases: Record<string, readonly string[]> = {
  market: ["street market", "food market"],
  ferry: ["ferryboat", "ferry boat"],
  recipe: ["cooking recipe"],
  lantern: ["paper lantern"],
  ô: ["dù", "cái ô", "cái dù"],
  phà: ["chiếc phà", "tàu phà"],
  "công thức": ["công thức nấu ăn", "công thức món ăn"],
  "ấm trà": ["ấm pha trà", "bình trà"],
  "quà lưu niệm": ["đồ lưu niệm", "vật lưu niệm"],
  cầu: ["cây cầu"],
  raincoat: ["rain coat"],
};

export function matchesSprintAnswer(input: string, expected: string) {
  const guess = normalize(input).replace(/^(an?|the) /u, "");
  return [expected, ...(aliases[expected] ?? [])].some((value) => normalize(value) === guess);
}

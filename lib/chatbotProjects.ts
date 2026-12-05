export type ProjectKey =
  | "baristha-vandana"
  | "annaprashana"
  | "swasthya-vikas"
  | "samparker-bandhan"
  | "aanandam"
  | "shyamalima"
  | "utsaho"
  | "kutumba";

export interface ChatbotProjectDefinition {
  key: ProjectKey;
  displayName: string;
  logo: string;
  description: string;
  dbNameRegex: RegExp;
}

export const CHATBOT_PROJECTS: Record<ProjectKey, ChatbotProjectDefinition> = {
  "baristha-vandana": {
    key: "baristha-vandana",
    displayName: "BARISTHA VANDANA",
    logo: "/project-logos/baristha-vandana.png",
    description:
      "Baristha Vandana is a social welfare initiative dedicated to supporting elderly people from underprivileged and vulnerable communities. Through this initiative, we provide essential food supplies, clothing, and other daily necessities to senior citizens who lack proper family or financial support. Our main aim is to ensure that elderly people can live with dignity, care, and respect while making their lives a little easier and more comfortable.",
    dbNameRegex: /baristha|vandana/i,
  },
  annaprashana: {
    key: "annaprashana",
    displayName: "ANNAPRASHANA",
    logo: "/project-logos/annaprashana.png",
    description:
      "Annaprashana is a community welfare initiative focused on improving the health and nutrition of underprivileged and malnourished children. Through this programme, we provide nutritious food kits, clothing, and other basic necessities to children in need. We also conduct awareness sessions and workshops for mothers and caregivers on child nutrition, breastfeeding, hygiene, immunization, and proper childcare. Our main aim is to reduce child malnutrition, promote healthy growth and development, and help mothers and families gain the knowledge needed to provide better care for their children.",
    dbNameRegex: /annaprashan/i,
  },
  "swasthya-vikas": {
    key: "swasthya-vikas",
    displayName: "SWASTHYA VIKAS",
    logo: "/project-logos/swasthya-vikas.png",
    description:
      "Swasthya Vikas is a health and nutrition initiative focused on improving the well-being of underprivileged and vulnerable communities across West Bengal. Through this programme, we organize free diet consultation camps, health check-up camps, and voluntary blood donation drives. We also provide monthly nutritional support to TB patients and conduct health screenings for street beggars and other people in need. Our main aim is to make basic healthcare, proper nutrition, and medical support accessible to everyone, especially those who cannot afford these essential services.",
    dbNameRegex: /swasthya|sastha|vikas/i,
  },
  "samparker-bandhan": {
    key: "samparker-bandhan",
    displayName: "SAMPARKER BANDHAN",
    logo: "/project-logos/samparker-bandhan.png",
    description:
      "Somparker Bandhan is a social welfare initiative focused on spreading love, care, and togetherness among underprivileged and vulnerable people. Through celebrations like Bhai Phonta and Raksha Bandhan, we share happiness and build meaningful connections with those in need. On Bhai Phonta, we distribute nutritious lunch packets and gifts to 100 street beggars. On Raksha Bandhan, we celebrate with cancer patients by offering emotional support, organic rakhis, and nutritious food to 100 patients. Our main aim is to spread kindness, promote social inclusion, and make everyone feel valued, respected, and cared for.",
    dbNameRegex: /samparker|somparker|bandhan|bondhon/i,
  },
  aanandam: {
    key: "aanandam",
    displayName: "AANANDAM",
    logo: "/project-logos/aanandam.png",
    description:
      "Aanandam is a community welfare initiative focused on spreading happiness and bringing people together through celebrations and social activities. During Durga Puja, we organize pandal hopping for 100 underprivileged senior citizens and distribute new clothes and nutritious food packets. Through our Damodar Mela initiative, we arrange community picnics, distribute blankets to people in need during winter, support local vendors, fishermen, and artisans, and organize free health check-up camps. Our main aim is to bring joy to underprivileged people, promote social inclusion, support local communities, and make everyone feel cared for and valued.",
    dbNameRegex: /a?anandam/i,
  },
  shyamalima: {
    key: "shyamalima",
    displayName: "SHYAMALIMA",
    logo: "/project-logos/shyamalima.png",
    description:
      "Shyamalima is an environmental initiative focused on creating a greener and healthier future. Through this programme, we celebrate World Earth Day and World Environment Day, organize tree plantation drives, and develop kitchen gardens in schools to encourage environmental awareness and healthy eating habits among children. Our main aim is to protect nature, promote sustainable living, and inspire communities to take care of the environment for future generations.",
    dbNameRegex: /shyamalima|syamolima/i,
  },
  utsaho: {
    key: "utsaho",
    displayName: "UTSAHO",
    logo: "/project-logos/utsaho.png",
    description:
      "Utsaho is a social awareness and empowerment initiative focused on inspiring people, promoting equality, and recognizing achievements. Through this programme, we celebrate National Girl Child Day, International Mother Language Day, World NGO Day, International Women's Day, and National Sports Day. We also recognize talented Madhyamik (MP) and Higher Secondary (HS) students for their academic achievements. Our main aim is to encourage education, empower girls and women, promote cultural awareness, celebrate diversity, and inspire people to contribute positively to society.",
    dbNameRegex: /utsah?o|utsab?o/i,
  },
  kutumba: {
    key: "kutumba",
    displayName: "KUTUMBA",
    logo: "/project-logos/kutumba.png",
    description:
      "Kutumba is a community welfare initiative focused on supporting underprivileged and marginalized people by providing food, clothing, and other basic necessities. Through this programme, we organize weekly food distribution every Saturday, serving around 70 people in need. We also distribute food during Ramadan and Eid, organize tricolor-themed food distribution programmes, and provide new clothes and food to Shabar tribal communities. Our main aim is to reduce hunger, support vulnerable families, and promote unity, kindness, and a sense of togetherness within society.",
    dbNameRegex: /kutumba/i,
  },
};

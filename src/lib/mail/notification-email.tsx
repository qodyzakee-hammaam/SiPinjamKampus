import { Body, Container, Heading, Html, Text } from "@react-email/components";
import { render, toPlainText } from "@react-email/render";

export async function renderNotificationEmail(name: string, message: string) {
  const subject = "Kabar peminjaman Anda di SiPinjam Kampus";
  const html = await render(
    <Html lang="id">
      <Body>
        <Container>
          <Heading as="h1">SiPinjam Kampus</Heading>
          <Text>Halo, {name}.</Text>
          <Text>{message}</Text>
          <Text>Lihat rincian di menu Peminjaman Saya.</Text>
        </Container>
      </Body>
    </Html>,
  );
  return { subject, html, text: toPlainText(html) };
}

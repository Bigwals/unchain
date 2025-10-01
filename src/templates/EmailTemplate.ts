export const tokenEmailTemplate = (firstName: string, token: string) => {
  const verifyUrl = `https://https://6726a2cb-0b01-4783-af7f-2ea5dcc6e95d.e1-us-east-azure.choreoapps.dev/api/v1/verify-email?token=${encodeURIComponent(token)}`;

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; background-color: #f9f9f9; text-align: center;">
      <h2 style="color: #333;">Hello ${firstName},</h2>
      <p style="font-size: 16px;">Thank you for registering with us.</p>
      <p style="font-size: 16px;">Please click the link below to verify your email address:</p>
      <a href="${verifyUrl}" style="display: inline-block; font-size: 16px; color: #fff; background-color: #0d6efd; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin: 20px 0;">
        Verify Email
      </a>
      <p style="font-size: 14px; color: #555;">This link will expire in 2 minutes.</p>
      <p style="font-size: 14px; color: #999;">If you didn’t request this, please ignore this email.</p>
      <hr style="margin: 20px 0;">
      <p style="font-size: 12px; color: #bbb;">&copy; ${new Date().getFullYear()} Unchain3D. All rights reserved.</p>
    </div>
  `;
};

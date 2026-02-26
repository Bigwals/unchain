export const tokenEmailTemplate = (firstName: string, token: string) => {
  const verifyUrl = `https://famous-daifuku-36b007.netlify.app/verify-email?token=${encodeURIComponent(token)}`;
  // const verifyUrl = `http://localhost:3000/verify-email?token=${encodeURIComponent(token)}`;
   
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; background-color: #f9f9f9; text-align: center;">
      <h2 style="color: #333;">Hello ${firstName},</h2>
      <p style="font-size: 16px;">Thank you for registering with us.</p>
      <p style="font-size: 16px;">Please click the link below to verify your email address:</p>
      <a href="${verifyUrl}" style="display: inline-block; font-size: 16px; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin: 20px 0;">
        https://reach.unchain3d.io/verify-email?token=${encodeURIComponent(token)}
      </a>
      <p style="font-size: 14px; color: #555;">This link will expire in 20 minutes.</p>
      <p style="font-size: 14px; color: #999;">If you didn’t request this, please ignore this email.</p>
      <hr style="margin: 20px 0;">
      <p style="font-size: 12px; color: #bbb;">&copy; ${new Date().getFullYear()} Unchain3D. All rights reserved.</p>
    </div>
  `;
};


export const passwordTokenEmailTemplate = (firstName: string, token: string) => {
  const verifyUrl = `https://reach.unchain3d.io/new-password?token=${encodeURIComponent(token)}`;

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; background-color: #f9f9f9; text-align: center;">
      <h2 style="color: #333;">Hello ${firstName},</h2>
      <p style="font-size: 16px;">We received a request to reset your password for your Unchain3D account.</p>
      <p style="font-size: 16px;">If you made this request, please click the button below to reset your password:</p>
      <a href="${verifyUrl}" style="display: inline-block; font-size: 16px; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin: 20px 0;">
          ${verifyUrl}
      </a>
      <p style="font-size: 14px; color: #555;">This link will expire in 20 minutes.</p>
      <p style="font-size: 14px; color: #999;">If you didn’t request this, please ignore this email.</p>
      <hr style="margin: 20px 0;">
      <p style="font-size: 12px; color: #bbb;">&copy; ${new Date().getFullYear()} Unchain3D. All rights reserved.</p>
    </div>
  `;
};

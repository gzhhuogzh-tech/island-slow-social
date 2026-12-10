// 模块：页面 · 登录/注册（Login）
// 职责：登录 / 注册：同一个页面，两个页签
import { router } from '@kit.ArkUI';
import { Palette, Theme } from '../common/Theme';
import { ApiClient, LoginData, IslandUser } from '../common/ApiClient';
import { TokenStore } from '../common/TokenStore';
import { Session } from '../common/Session';
import { GlassButton, GlassPill } from '../components/Glass';
import { StarField, BreathGlow } from '../components/Atmosphere';

/**
 * 登录 / 注册：同一个页面，两个页签。
 * 成功后写入 token，直接回岛上。
 */
@Entry
@Component
struct Login {
  @StorageProp('imageTick') imageTick: number = 0;
  @State mode: string = 'login';
  @State loginName: string = '';
  @State password: string = '';
  @State nickname: string = '';
  @State busy: boolean = false;
  @State message: string = '';
  @State night: boolean = false;
  @State appear: boolean = false;

  aboutToAppear(): void {
    Theme.init(new Date().getHours());
    this.night = Theme.isNight();
    const params = router.getParams() as Record<string, Object>;
    if (params !== null && params !== undefined && params['mode'] !== undefined) {
      this.mode = params['mode'] as string;
    }
    animateTo({ duration: 520, curve: Curve.FastOutSlowIn }, () => {
      this.appear = true;
    });
  }

  private canSubmit(): boolean {
    if (this.loginName.trim().length < 4 || this.password.length < 8) {
      return false;
    }
    return !this.busy;
  }

  async submit(): Promise<void> {
    if (!this.canSubmit()) {
      this.message = this.loginName.trim().length < 4 ? '登录名至少 4 位' : '密码至少 8 位';
      return;
    }
    this.busy = true;
    this.message = '';
    try {
      const data: LoginData = this.mode === 'login'
        ? await ApiClient.login(this.loginName.trim(), this.password)
        : await ApiClient.register(this.loginName.trim(), this.password, this.nickname.trim());
      const user: IslandUser = data.user;
      TokenStore.setSession(data.token, user.id,
        user.nickname === undefined ? '' : user.nickname,
        user.userNo === undefined ? '' : user.userNo,
        data.expiresAt === undefined ? '' : data.expiresAt,
        true);
      router.replaceUrl({ url: 'pages/Home' });
    } catch (e) {
      this.message = this.mode === 'login' ? '登录名或密码不对' : '这个登录名可能被占了，换一个试试';
    }
    this.busy = false;
  }

  async guest(): Promise<void> {
    // 已有游客 token 就直接复用，避免每次进登录页都新建一个游客账号
    if (!TokenStore.hasToken()) {
      await Session.guestEntry(4500);
    }
    router.replaceUrl({ url: 'pages/Home' });
  }

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      Image(this.night ? $rawfile('img/night_hero.jpg') : $rawfile('img/day_island.jpg'))
        .width('100%')
        .height('100%')
        .objectFit(ImageFit.Cover)
      Column()
        .width('100%')
        .height('100%')
        .linearGradient({
          angle: 180,
          colors: [['rgba(6,12,28,0.55)', 0.0], ['rgba(6,12,28,0.82)', 0.55], ['rgba(6,12,28,0.94)', 1.0]]
        })
      if (this.night) {
        StarField()
      }
      BreathGlow({ diameter: 260, warm: true })
        .position({ x: '55%', y: 90 })
        .translate({ x: -130, y: -130 })
        .hitTestBehavior(HitTestMode.None)

      Column() {
        Row() {
          Text('‹')
            .fontSize(24)
            .fontColor(Theme.textOnImage())
            .width(44)
            .height(44)
            .textAlign(TextAlign.Center)
            .onClick(() => router.back())
          Blank()
          Text('ISLAND')
            .fontFamily(Theme.fontDisplay())
            .fontSize(16)
            .letterSpacing(5)
            .fontColor(Theme.textOnImage())
            .padding({ right: 10 })
        }
        .width('100%')
        .padding({ top: 8 })

        Blank()

        Column() {
          Text(this.mode === 'login' ? '回到岛上' : '第一次来')
            .fontFamily(Theme.fontBody())
            .fontSize(28)
            .fontWeight(FontWeight.Medium)
            .fontColor(Theme.textOnImage())
          Text(this.mode === 'login' ? '用你的岛名和密码' : '起一个岛名，留一把钥匙')
            .fontFamily(Theme.fontBody())
            .fontSize(12)
            .fontColor(Theme.textOnImageSoft())
            .margin({ top: 8 })
        }
        .alignItems(HorizontalAlign.Start)
        .width('100%')
        .padding({ left: 24, right: 24 })

        Row({ space: 8 }) {
          GlassPill({ label: '登录', selected: this.mode === 'login', onTap: () => { this.mode = 'login'; this.message = ''; } })
          GlassPill({ label: '注册', selected: this.mode === 'register', onTap: () => { this.mode = 'register'; this.message = ''; } })
        }
        .width('100%')
        .padding({ left: 24, right: 24, top: 24, bottom: 8 })

        Column() {
          TextInput({ text: this.loginName, placeholder: '登录名（字母、数字、下划线）' })
            .height(48)
            .fontSize(14)
            .fontColor(Theme.textOnImage())
            .placeholderColor(Theme.textOnImageFaint())
            .backgroundColor('rgba(255,255,255,0.10)')
            .borderRadius(Theme.radiusInput())
            .border({ width: 1, color: 'rgba(255,255,255,0.18)' })
            .padding({ left: 16, right: 16 })
            .margin({ bottom: 12 })
            .onChange((v: string) => {
              this.loginName = v;
            })
          TextInput({ text: this.password, placeholder: '密码（至少 8 位）' })
            .type(InputType.Password)
            .height(48)
            .fontSize(14)
            .fontColor(Theme.textOnImage())
            .placeholderColor(Theme.textOnImageFaint())
            .backgroundColor('rgba(255,255,255,0.10)')
            .borderRadius(Theme.radiusInput())
            .border({ width: 1, color: 'rgba(255,255,255,0.18)' })
            .padding({ left: 16, right: 16 })
            .onChange((v: string) => {
              this.password = v;
            })
          if (this.mode === 'register') {
            TextInput({ text: this.nickname, placeholder: '岛名（可以之后再改）' })
              .height(48)
              .fontSize(14)
              .fontColor(Theme.textOnImage())
              .placeholderColor(Theme.textOnImageFaint())
              .backgroundColor('rgba(255,255,255,0.10)')
              .borderRadius(Theme.radiusInput())
              .border({ width: 1, color: 'rgba(255,255,255,0.18)' })
              .padding({ left: 16, right: 16 })
              .margin({ top: 12 })
              .onChange((v: string) => {
                this.nickname = v;
              })
          }
          if (this.message.length > 0) {
            Text(this.message)
              .fontFamily(Theme.fontBody())
              .fontSize(11)
              .fontColor('rgba(240,192,112,0.9)')
              .margin({ top: 10 })
          }
        }
        .width('100%')
        .padding({ left: 24, right: 24, top: 12 })

        Blank()

        GlassButton({
          label: this.busy ? '正在靠岸…' : (this.mode === 'login' ? '登录' : '注册并登岛'),
          primary: true,
          clickable: !this.busy,
          fullWidth: true,
          onTap: () => {
            this.submit();
          }
        })
          .margin({ left: 24, right: 24 })

        Text('先以游客身份进去')
          .fontFamily(Theme.fontBody())
          .fontSize(11)
          .fontColor(Theme.textOnImageFaint())
          .padding(12)
          .margin({ top: 8, bottom: 26 })
          .onClick(() => {
            this.guest();
          })
      }
      .width('100%')
      .height('100%')
      .opacity(this.appear ? 1 : 0)
      .translate({ y: this.appear ? 0 : 14 })
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Palette.nightTop)
  }

  pageTransition() {
    PageTransitionEnter({ duration: 420, curve: Curve.FastOutSlowIn })
      .opacity(0)
      .scale({ x: 1.02, y: 1.02 })
    PageTransitionExit({ duration: 260, curve: Curve.EaseIn })
      .opacity(0)
  }
}
